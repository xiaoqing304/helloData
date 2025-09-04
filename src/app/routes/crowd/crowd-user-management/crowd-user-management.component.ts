import {Component, OnInit, ChangeDetectorRef, ViewChild, HostBinding} from "@angular/core";
import {NzMessageService} from "ng-zorro-antd";
import {Router} from "@angular/router";
import {NzModalService} from "ng-zorro-antd/modal";
import {CrowdCreateByFileComponent} from "../crowd-create-by-file/crowd-create-by-file.component";
import {
  CrowdService
} from "src/app/core/services/crowd.service";
import {CommonService} from "src/app/core/services/common.service";
import {ActivatedRoute} from "@angular/router";
import {Subscription} from "rxjs";
import {FormGroup} from "@angular/forms";
import {checkAllForm} from "src/app/shared/utils/form";
import {TtI18nBase} from "../../../shared/i18n/tt-i18n.base";
import {I18nService} from "../../../core/services/i18n.service";
import {CrowdListItemModel} from "../../../interface/crowd";
import {CreateExaminationComponent} from "./create-examination/create-examination.component";
import {ColumnCfg, CommonTableComponent} from "../../../shared/common-table/common-table.component";
import * as moment from "moment";
import {crowdAPIStatus, crowdStatus} from "../common";
import {formatNumber} from "../../../shared/utils/unit";
import {mergeMap} from "rxjs/operators";
import {TrackServerReqService} from "../../../core/services/track-server-req.service";
import {SettingsService} from "src/app/core/services/settings.service";
import {environment} from 'src/environments/environment';
import {TableField} from "src/app/interface/base";
import {DeviceService} from "src/app/core/services/device.service";

@Component({
  selector: "app-crowd-user-management",
  templateUrl: "./crowd-user-management.component.html",
  styleUrls: ["./crowd-user-management.component.less"]
})
export class CrowdUserManagementComponent extends TtI18nBase implements OnInit {
  @ViewChild(CommonTableComponent, {static: false}) tableComp: CommonTableComponent;

  constructor(
    private routerForRecive: ActivatedRoute,
    private tsr: TrackServerReqService,
    private router: Router,
    private changeDetectionRef: ChangeDetectorRef,
    private modalService: NzModalService,
    private crowdService: CrowdService,
    private commonService: CommonService,
    private msg: NzMessageService,
    protected i18nService: I18nService,
    private settingsService: SettingsService,
    private deviceService: DeviceService
  ) {
    super(i18nService)
  }

  private subs: Subscription[] = [];
  crowdStatus = crowdStatus
  crowdAPIStatus = crowdAPIStatus
  private currentApiInstanceId = "";
  timestamp = Date.now()
  current_api_duration_start: number | Date = Date.now();
  current_api_duration_days = 7;
  userInfo = ''

  @HostBinding('class.is_mobile') get isMobile() {
    return this.deviceService.isMobile;
  }

  tableCol: ColumnCfg[] = [
    {key: 'id', sort: 'number', width: '5%', ellipsis: true},
    {
      key: 'name', filter: 'fuzzy', ellipsis: true, filterWidth: '300px', clearTooltipAfterClick: true,
      filterFn: (value, data) => String(data.id + '$$' + data.name + '$$' + data.owner).toLowerCase().includes(value?.trim().toLowerCase())
    },
    {key: 'owner', ellipsis: true, width: '10%'},
    // {key: 'type', width: '8%', format: v => this.titleForStatus(v)},
    {key: 'status', width: '10%'},
    {key: 'api_status', filter: Object.keys(crowdAPIStatus).map(i => ({value: i, text: crowdAPIStatus[i].name})), visible: false},
    {key: 'crowd_size', width: '8%', sort: 'number', format: v => formatNumber(v) ?? '-'},
    {key: 'create_time', sort: 'date', format: (value) => moment(value).format('YYYY-MM-DD')},
    {key: 'expired_time', sort: 'date', format: (value) => value ? moment(value).format('YYYY-MM-DD') : '-'},
    {key: 'update_time', width: '9%', sort: 'date', format: (value) => moment(value).format('YYYY-MM-DD')},
    {key: 'namespace', width: '8%', ellipsis: true},
    {key: 'action', width: '10%'}
  ]
  allCrowdList: CrowdListItemModel[] = [];
  createVisible = false;
  apiModalVisible = false;
  scrollTop = 0;
  isOwnerItem = (item: CrowdListItemModel) => item.owner?.split(',').includes(this.username) || item.creator === this.commonService.username;
  field: TableField = {alias: '', type: ''}

  get username() {
    return this.commonService.ldapName;
  }

  private statusInfo = {
    new: {name: "创建成功", color: "green"},
    analyzable: {name: "规则验证成功", color: "green"},
    online: {name: "可用", color: "green"},
    error: {name: "错误", color: "red"},
    closed: {name: "已停用", color: "red"},
    retired: {name: "已过期", color: "red"},
    refresh: {name: "每日更新", color: "green"},
    upload: {name: "文件上传", color: "green"},
    append: {name: "每日追加", color: "green"},
    neverConfigured: {name: "未配置", color: "#EBEDEF"},
    progressing: {name: "处理中", color: "#FFD700"},
    need_examine: {name: "待审批", color: "#ff5900"},
    examining: {name: "审批中", color: "#00d6de"},
    available: {name: "可用", color: "green"}
  };

  ngOnInit() {
    this.subs.push(this.tsr.appChange.subscribe(v => {
      this.getCrowdList();
      this.commonService.getDimensionCache({table_id: '' + this.tsr.currentApp.factTableId}).subscribe(data => {
        this.field = data.find(i => i.actor_key)
      })
    }))
    this.subs.push(
      this.routerForRecive.url.subscribe(queryParams => {
        if (this.router.getCurrentNavigation()?.extras?.state?.refresh) {
          this.tableComp?.reset();
          this.refreshCrowdList();
        } else {
          if (this.scrollTop) {
            setTimeout(() => {
              document.getElementById('base-layout-scroll-content').scrollTop = this.scrollTop;
            });
          }
        }
      })
    );


  }

  get isSuperman() {
    return this.commonService.isSuperman()
  }

  private getCrowdList() {
    this.commonService.getUserInfoCache()
      .pipe(mergeMap(_ => this.crowdService.getCrowdListCache()))
      .subscribe(list => {
        this.allCrowdList = list?.map(i => ({...i, action: this.itemActionButtons(i)})) || [];
        this.userInfo = this.tsr.ageisUserInfo.email.split('@')[0];
      });
  }

  private refreshCrowdList() {
    this.crowdService.refreshCrowdListCache().subscribe(list => {
      this.allCrowdList = list?.map(i => ({...i, action: this.itemActionButtons(i)})) || [];
    });
  }

  itemActionButtons(item: CrowdListItemModel) {
    if (!item) return [];
    const allow = item.owner?.split(',')?.includes(this.username) || this.isSuperman;
    const btns: { icon: string, title: string, confirm?: string, handler: Function }[] = [];
    if (item.type !== 'upload') {
      btns.push({
        icon: 'edit',
        title: this.i18nText('manage.table.Actions.Edit') || '编辑',
        handler: () => this.edit(String(item.id))
      })
      btns.push({
        icon: 'copy',
        title: this.i18nText('manage.table.Actions.Copy') || '复制',
        handler: () => this.copy(String(item.id))
      })

    }
    if (item.status !== 'progressing' && allow) {
      btns.push({
        icon: 'delete',
        title: this.i18nText('manage.table.Actions.Delete') || 'Delete',
        confirm: this.i18nText('manage.table.Actions.Delete.tip') || '确定删除？',
        handler: () => this.delete(String(item.id))
      });
      btns.push({
        icon: 'cloud-sync',
        title: this.i18nText('manage.table.Actions.compute') || '重新计算',
        confirm: this.i18nText('manage.table.Actions.compute.tip') || '确定进行重新计算？',
        handler: () => this.reCompute(String(item.id))
      })
    }
    if (['available', 'retired'].includes(item.api_status) && allow) {
      btns.push({
        icon: 'api',
        title: this.i18nText('crowd.management.actions.续约') || '续约',
        handler: () => this.addApiInstanceForId(String(item.id))
      })
    }
    if (item.api_status === 'need_examine') {
      btns.push({
        icon: 'audit',
        title: this.i18nText('crowd.examination.button') || '申请API服务',
        handler: () => this.createExamination(item)
      })
    }

    if (item.status === 'available') {
      btns.push({
        icon: 'download',
        title: this.i18nText('manage.table.Actions.Download') || '导出(CSV格式)',
        handler: () => this.downLoad(String(item.id))
      })
    }
    return btns
  }

  createFromFile() {
    let prop = {userInfo: this.userInfo}
    this.modalService.create({
      nzTitle: this.i18nText('crowd.management.button.upload') || "文件上传人群",
      nzWidth: "800",
      nzComponentParams: prop,
      nzContent: CrowdCreateByFileComponent,
      nzOnOk: (instance: CrowdCreateByFileComponent) => {
        if (!instance.cohortId || instance.cohortId == "") {
          this.msg.error(this.i18nText('crowd.management.message.error.fileRequired') || "请上传文件");
          return false;
        }

        checkAllForm(instance.group);
        if (!instance.group.valid) {
          this.msg.error(this.i18nText('crowd.management.message.error.formError') || "表单填写有误");
          return false;
        }
        const uploadForm = this.formDataFor(instance.group, instance.cohortId);
        console.log(this.field);

        this.crowdService.createNewCrowd(uploadForm).subscribe(x => {
          if (!x) {
            return;
          }
          this.msg.success(this.i18nText('crowd.management.message.success.create') || "创建人群成功");
          this.refreshCrowdList();
        })
        console.log(JSON.stringify(uploadForm));
      }
    });
  }

  formDataFor(group: FormGroup, cohortId: string) {
    const start = group.get("api_duration_start").value.valueOf();
    const api_duration_days = group.get("api_duration_days").value as number;
    const end = start + api_duration_days * 24 * 60 * 60 * 1000;

    const api_duration = [{start, end}];
    const conditions = {
      type: "compare",
      dim: {
        alias: this.field?.alias,
        type: "original_column",
        identifier: this.field?.id
      },
      operator: "in_cohort",
      values: [cohortId]
    };
    const name = group.get("name").value.valueOf();
    const api_namespace = group.get("api_namespace").value.valueOf();
    const description = group.get("description").value.valueOf();
    const managers = group.get("managers").value.join(",");
    const api_enable = group.get("api_enable").value.valueOf();
    const api_tag = 'upload' + "_" + cohortId
    const type = "upload";
    const cohorts = [];
    const datasource_id = group.get("datasource_id").value.valueOf();
    const params = {
      api_duration,
      conditions,
      api_namespace,
      name,
      managers,
      description,
      api_enable,
      type,
      cohorts,
      datasource_id
    }
    let result = api_enable ? {...params, api_tag} : params
    return result;
  }

  createNew() {
    this.createVisible = true
  }

  createCrowd() {
    this.createVisible = false
    setTimeout(() => {
      this.router.navigate(["/crowd/create"], {
        queryParams: {}
      });
    })
  }

  titleForStatus(status) {
    const statusInfo = this.statusInfo[status];
    if (statusInfo) {
      return this.i18nText('crowd.management.statusInfo.' + statusInfo.name) || statusInfo.name;
    }
    return status;
  }

  edit(id: string, idx?: number) {
    this.scrollTop = document.getElementById('base-layout-scroll-content')?.scrollTop || 0;
    this.router.navigate(["/crowd/create"], {
      queryParams: {id: id}
    });
  }

  copy(id: string, idx?: number) {
    this.scrollTop = document.getElementById('base-layout-scroll-content')?.scrollTop || 0;
    this.router.navigate(["/crowd/create"], {
      queryParams: {id: id, copy: true}
    });
  }

  delete(id: String,) {
    this.crowdService.deleteCrowdWithId(id).subscribe(x => {
      this.refreshCrowdList();
    });
  }

  downLoad(crowd_id: String, timestamp: String | Number = this.timestamp) {
    let token = localStorage.getItem('token')
    let url = `${environment.BE_URL}/javapoints/thor/thor/crowd/download_user_list?crowd_id=${crowd_id}&timestamp=${timestamp}&point-aegis-token=${token}`
    window.open(url)
  }

  reCompute(id: String) {
    this.crowdService.reCompute(id).subscribe(x => {
      this.refreshCrowdList();
    });
  }

  addApiInstanceForId(id: string) {
    this.apiModalVisible = true;
    this.currentApiInstanceId = id;
  }

  addApiInstance(event: MouseEvent) {
    if (!this.currentApiInstanceId) {
      return;
    }
    if (!this.current_api_duration_start) {
      return;
    }
    if (!this.current_api_duration_days) {
      return;
    }
    const time = this.current_api_duration_start instanceof Date ?
      this.current_api_duration_start.getTime() : this.current_api_duration_start
    const api_duration_end =
      time +
      this.current_api_duration_days * 24 * 60 * 60 * 1000;
    this.crowdService
      .addApiInstance(
        this.currentApiInstanceId,
        time,
        api_duration_end
      )
      .subscribe(x => {
        this.apiModalVisible = false;
        this.refreshCrowdList();
        this.msg.success('提交成功')
      });
  }

  createExamination(data: CrowdListItemModel) {
    const _this = this;
    const modal = this.modalService.create({
      nzTitle: this.i18nText('crowd.examination.title') || '创建工单',
      nzContent: CreateExaminationComponent,
      nzComponentParams: {crowd: data},
      nzWidth: 800,
      nzMaskClosable: true,
      nzFooter: [
        {
          label: this.i18nText('modal.form.cancel') || '取消',
          onClick: () => modal.close()
        },
        {
          label: this.i18nText('modal.form.ok') || '确认',
          type: 'primary',
          onClick(componentInstance) {
            this.loading = true;
            componentInstance.submit().subscribe(v => {
              this.loading = false;
              _this.msg.success('申请已提交')
              _this.refreshCrowdList();
              modal.close();
            }, error => {
              this.loading = false
            });
          }
        }
      ]
    });
  }

  ngOnDestroy(): void {
    this.changeDetectionRef.detach();
  }

  clickLink(ev) {
    // ev.target.parentNode.dispatchEvent(new MouseEvent('mouseleave'))
  }
}
