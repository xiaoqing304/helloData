import {Component, EventEmitter, HostBinding, Input, OnInit, Output} from '@angular/core';
import {FormBuilder, FormControl, FormGroup, ValidationErrors, Validators} from "@angular/forms";
import {CrowdService} from "../../../../core/services/crowd.service";
import {CommonService} from "../../../../core/services/common.service";
import {NzMessageService, NzModalService} from "ng-zorro-antd";
import {Router} from "@angular/router";
import {I18nService} from "../../../../core/services/i18n.service";
import {forkJoin, Observable, Observer, of, throwError} from "rxjs";
import {catchError, map, mergeMap, tap} from "rxjs/operators";
import {createDateInstance} from "../../../utils/date";
import {validateForm} from "../../../utils/form";
import {TtI18nBase} from "../../../i18n/tt-i18n.base";
import {CrowdFilter} from "./crowd-filter-group/crowd-filter";
import {CrowdNameSpaceModel, CrowdTableInfo, EmployeeModel, ModuleEventModel} from "../../../../interface/crowd";
import {FieldCategory, FilterMode, TableField} from "../../../../interface/base";
import {TrackServerReqService} from "../../../../core/services/track-server-req.service";
import { DeviceService } from 'src/app/core/services/device.service';
import {dateMoment} from "../../../tt-chart/chart/utils";

@Component({
  selector: 'app-crowd-form',
  templateUrl: './crowd-form.component.html',
  styleUrls: ['./crowd-form.component.less']
})
export class CrowdFormComponent extends TtI18nBase implements OnInit {

  constructor(
    private fb: FormBuilder,
    private crowdService: CrowdService,
    private commonService: CommonService,
    private msg: NzMessageService,
    private nzModalService: NzModalService,
    private router: Router,
    protected i18nService: I18nService,
    private tsr: TrackServerReqService,
    private deviceService:DeviceService
  ) {
    super(i18nService)
  }

  title: String = "";
  @Input() crowdId: string;
  @Input() forCopy: boolean = false;
  @Output() onClickSave = new EventEmitter<boolean>()
  @Output() onClickBack = new EventEmitter()
  @HostBinding('class.is_mobile') get isMobile () {
    return this.deviceService.isMobile;
  }
  actorList = [];
  FilterMode = FilterMode;
  allEmployees: EmployeeModel[] = [];
  allBusinessType: CrowdNameSpaceModel[] = [];
  crowdTableList: CrowdTableInfo[] = [];
  crowdFilter: CrowdFilter;
  isHistoryData = false;
  currentId = this.tsr.currentApp.factTableId;
  namespace :boolean
  isSuperman :boolean
  filterFuncs = [(t: TableField) => {
    return [FieldCategory.UserAttr, FieldCategory.ActorMetric].includes(t.category_type) && t.table_id === this.currentId;
  }];
  group: FormGroup = this.defaultGroupFrom();
  private origin_api_enable: boolean = true;
  private origin_tag_enable: boolean = true;


  /** measure对应的函数 */
  /** dimension对应的操作符 */
  allowEdit = true;

  /* *****************************init*********************************** */
  ngOnInit() {
    this.crowdFilter = new CrowdFilter(this.group, this.commonService, this.fb);
    if (this.crowdId) {
      this.fetchCrowdDetail();
    } else {
      this.fetchTableInfo().subscribe();
      this.crowdFilter.addFilter('property');
      this.crowdFilter.form.markAsUntouched();
      this.crowdFilter.form.markAsPristine();
    }

    this.crowdService.getAllNameSpace().subscribe((x) => {
      this.allBusinessType = x;
    });

    this.crowdService.getEmployeesCache().subscribe((allEmployees) => {
      this.allEmployees = allEmployees;
    });
    this.commonService.getUserInfoCache().subscribe((x) => {
      const username = x.ldap_name;
      const managers = this.group.get("managers").value as Array<String>;
      if (username in managers) {
      } else {
        managers.push(username);
      }
    });
     this.commonService.getDimensionCache({table_id: this.tsr.currentApp.factTableId + ''}).subscribe((v) => {
      this.actorList = v.filter(x => x.actor_key)
    });
  }

  get filteredBusiness() {
    const id = this.group.get('datasource_id').value;
    return this.allBusinessType.filter(i => i.datasource_id === id);
  }

  get showReturnConfirm() {
    return location.pathname !== '/crowd/create' && this.group.dirty;
  }



  // 初始化
  private defaultGroupFrom() {
    return this.fb.group({
      actor_id: ["", Validators.required],
      name: [
        "",
        [Validators.required],
        [
          (control: FormControl): Observable<ValidationErrors | null> =>
            this.crowdService.getCrowdListCache().pipe(
              map((v) =>
                !(this.crowdId && !this.forCopy) && // 编辑状态不进行校验
                v.find((i) => i.name == control.value.trim())
                  ? {duplicated: true}
                  : null
              ),
              catchError(() => of(null))
            ),
        ],
      ],
      datasource_id: [this.tsr.currentApp.projectId, Validators.required],
      crowdTableInfo: [{id: this.tsr.currentApp.factTableId, fact_table_id: this.tsr.currentApp.factTableId}],
      description: ["", Validators.required],
      managers: [[], Validators.required],
      type: ['refresh'],
      api_tag_addition_columns: [],
      api_enable: [false],
      tag_enable: [false],
      api_tag: [
        "",
        [],
        // [
        //   (control: FormControl): Observable<ValidationErrors | null> => {
        //     return this.apiTagVerify(control);
        //   },
        // ],
      ],
      api_namespace: ["", (control: FormControl) => control?.parent?.get('api_enable')?.value ? Validators.required(control) : null],
      analysis_enable: [true], //固定写死 不需要传入后端
      api_duration_start: [Date.now(), Validators.required], //this.group.setControl("api_duration_start", this.fb.control(Date.now()));
      api_duration_days: [7],

      // type: ["refresh"], // 人群更新形式
    });
  }

  private apiTagVerify(
    control: FormControl
  ): Observable<ValidationErrors | null> {
    return Observable.create((observer: Observer<ValidationErrors | null>) => {
      if (!this.group) {
        observer.next(null);
        observer.complete();
      }
      else if (this.group.get("tag_enable").value == true) {
        const currentValue = control.value.trim();
        const regExp = /^[A-Za-z][A-Za-z0-9_]*$/;
        if (!regExp.test(currentValue)) {
          observer.next({stringError: true});
          observer.complete();
        } else {
          this.crowdService.getCrowdListCache().subscribe(
            (v) => {
              console.log(v);
              const duplicated =
                v.find((i) => i.id !== +this.crowdId && i.api_tag == control.value.trim()) !== undefined;
              if (duplicated) {
                observer.next({duplicated: true});
              } else {
                observer.next(null);
              }
              observer.complete();
            }
          );
        }
      } else {
        observer.next(null);
        observer.complete();
      }
    });
  }

  private getModulesSubType(
    allModules: ModuleEventModel[],
    subType: "MC" | "MV" | "ME" | "MS"
  ): Array<ModuleEventModel> {
    return allModules.filter((item) => {
      if (!item.moduleEvents) {
        return false;
      }
      const eventCount = item.moduleEvents.filter((item) => {
        return item.moduleEventType == subType;
      }).length;
      return eventCount > 0;
    });
  }

  private getOtherEventSubType(
    allModules: ModuleEventModel[],
    subType: "用户行为补充事件" | "系统检查" | "后端"
  ): Array<ModuleEventModel> {
    return allModules.filter((item) => {
      return item.moduleType == subType;
    });
  }

  /* *****************************上传数据组织*********************************** */

  // 最终上传的参数 保存
  private get generateCreateParams() {
    var crowdCreateData = {};
    if (this.crowdId) {
      //编辑状态下携带
      crowdCreateData["id"] = this.crowdId;
    }
    crowdCreateData["name"] = this.group.get("name").value;
    crowdCreateData["description"] = this.group.get("description").value;
    crowdCreateData["managers"] = this.group.get("managers").value.join(",");
    const api_enable: boolean = this.group.get("api_enable").value;
    crowdCreateData["api_enable"] = this.group.get("api_enable").value;
    crowdCreateData["actor_id"] = this.group.get("actor_id").value;
    if (api_enable) {

      // 只有选择了 api 服务，才需要指定业务方
      crowdCreateData["api_namespace"] = this.group.get("api_namespace").value;
    }
    crowdCreateData["api_tag"] = !this.crowdId || this.forCopy ? String(Date.now()) : this.group.get("api_tag").value;
    crowdCreateData["api_tag_addition_columns"] = this.group.get("api_tag_addition_columns").value?.map(({alias, identifier, type}) => ({alias, identifier, type})) || [];
    crowdCreateData["type"] = this.group.get("type").value;
    crowdCreateData["api_duration"] = this.api_duration;
    const {cohorts, conditions} = this.crowdFilter.getData()

    crowdCreateData["conditions"] = conditions;
    crowdCreateData["cohorts"] = cohorts;
    crowdCreateData["datasource_id"] = this.group.get("datasource_id").value;
    return crowdCreateData;
  }

  // api_duration
  private get api_duration() {
    const start = this.group.get("api_duration_start").value.valueOf();

    const api_duration_days = this.group.get("api_duration_days")
      .value as number;
    const end = api_duration_days > 90 ? dateMoment('2029-12-31 00:00:00').valueOf() : start + api_duration_days * 24 * 60 * 60 * 1000;
    return [
      {
        start,
        end,
      },
    ];
  }

  // 暂时不用  后续用这个来转换between时间
  private getTimeInfoFrom(element: FormControl) {
    const startTime = element.get("between").value[0].valueOf();
    const endTime = element.get("between").value[1].valueOf();
    var startTimeValue: number;
    var endTimeValue: number;
    if (typeof startTime === "string") {
      startTimeValue = (createDateInstance(endTime) as Date).getTime();
      endTimeValue =( createDateInstance(startTime) as Date).getTime();
    } else {
      startTimeValue = startTime;
      endTimeValue = endTime;
    }
    return {
      start: {
        time: startTimeValue,
        desc: "last 3 days",
      },
      end: {
        time: endTimeValue,
        desc: "1ast 1 days",
      },
    };
  }

  /* *****************************edit数据填充 *********************************** */

  private fetchCrowdDetail() {
    forkJoin([
      this.crowdService.fetchCrowdDetail(this.crowdId),
      this.fetchTableInfo()
    ]).subscribe(([x]) => {
      this.namespace = (x.api_namespace as string)?.startsWith('push')
      this.isSuperman = this.commonService.isSuperman()
      this.allowEdit = x.api_status !== 'examining' && x["managers"]
        .split(",")
        .includes(this.commonService.ldapName) || this.commonService.isSuperman();
      this.fillData(x);
    });
  }

  setHistoryData(data) {
    this.isHistoryData = true;
    this.resetForm();
    this.fillData(data);
  }

  private fillData(data) {
    this.fillBasicData(data);
    this.updateCrowdTableInfo();
    const conditions = data["conditions"];
    const cohorts = data["cohorts"];

    setTimeout(() => this.crowdFilter.setData(conditions, cohorts));
  }

  private fillBasicData(data) {
    var name = data["name"];
    name = this.forCopy ? name + "_副本" : name;
    var description = data["description"];
    description = this.forCopy ? "复制自：" + description : description;
    const managers = data["managers"].split(",");
    const api_enable = data["api_enable"];
    this.origin_api_enable = api_enable;
    this.origin_tag_enable = data["api_tag"];
    const api_namespace = data["api_namespace"];
    const type = data["type"];
    const actor_id =  data["actor_id"];

    this.group.patchValue({
      name,
      datasource_id: data.datasource_id,
      actor_id,
      api_tag_addition_columns: data.api_tag_addition_columns,
      description,
      managers,
      api_enable,
      api_tag: data.api_tag,
      api_namespace,
      type,
    });

    const api_durations = data["api_duration"];
    if (api_durations && api_durations.length > 0) {
      const api_duration = api_durations[api_durations.length - 1];
      const api_duration_start = api_duration["start"];
      const api_duration_days =
        (api_duration["end"] - api_duration_start) / 1000 / 60 / 60 / 24;
      this.group.patchValue({
        api_duration_start,
        api_duration_days: api_duration_days > 90 ? 999 : api_duration_days,
      });
    }
    if (api_enable && !this.forCopy) {
      const tag_enable = true;
      // this.group.get("api_tag").disable()
      this.group.patchValue({
        tag_enable,
      });
    }
  }

  /* *************************表单相关*************************************** */

  get timeEditDisable() {
    if (this.crowdId && !this.forCopy && this.origin_api_enable) {
      //编辑状态并且之前指定了服务时间
      return true;
    }
    return false;
  }

  get tagEditDisable() {
    if (this.crowdId && !this.forCopy && this.origin_tag_enable) {
      //编辑状态并且之前设置过tag
      return true;
    }
    return false;
  }

  // 去掉名称的前后空格
  nameChange(e: MouseEvent) {
    const realName = this.group.get("name").value.trim();
    this.group.patchValue({name: realName});
  }

  tagNameChange(e: MouseEvent) {
    // const realTagName = this.group.get("api_tag").value.trim();
    // this.group.patchValue({api_tag: realTagName});
  }

  apiEnableChange(e: MouseEvent) {
    // if (this.group.get("api_enable").value == false) {
    //   this.group.setControl("type", this.fb.control("refresh"));
    // }
  }

  tagEnableChange(e: boolean) {
    this.group.get('api_enable').setValue(e);
    !e && this.group.setControl("type", this.fb.control("refresh"));

  }

  showHistoryModeTip() {
    if (!this.isHistoryData || this.group.dirty) {
      return of(true);
    }
    return new Observable(subscriber => {
      this.nzModalService.confirm({
        nzTitle: '回溯历史版本',
        nzContent: '确认保存当前历史版本？',
        nzOnCancel() {
          subscriber.error('Cancel')
          subscriber.complete();
        },
        nzOnOk() {
          subscriber.next(true)
          subscriber.complete();
        }
      })
    })
  }

  saveButtonPressed() {
    const uploadForm = this.generateCreateParams;
    console.log(uploadForm);

    this.showHistoryModeTip()
      .pipe(mergeMap(v => this.checkFormValidation()))
      .pipe(mergeMap(v => {
        if (!v) {
          this.msg.error("表单填写有误");
          return throwError('invalid')
        } else {
          return of(v)
        }
      }))
      .subscribe((valid) => {
        const shouldUpdate = this.forCopy ? false : this.crowdId ? true : false;
        const observable = shouldUpdate
          ? this.crowdService.updateCrowd(uploadForm)
          : this.crowdService.createNewCrowd(uploadForm);

        observable.subscribe((x) => {
            if (!x) {
              this.onClickSave.emit(false);
              return;
            }
            this.onClickSave.emit(true)
          },
          err => this.onClickSave.emit(false)
        );
      });
  }

  checkFormValidation(): Observable<boolean> {
    return validateForm(this.group);
  }

  ngAfterViewInit(): void {
  }

  resetForm() {
    this.group = this.defaultGroupFrom();
    this.crowdFilter?.destroy();
    this.crowdFilter = new CrowdFilter(this.group, this.commonService, this.fb);
  }

  return() {
    this.onClickBack.emit()
  }

  fetchTableInfo() {
    return this.crowdService.getTableInfoList().pipe(tap(v => {
      this.crowdTableList = v;
      this.updateCrowdTableInfo();
    }))
  }

  updateCrowdTableInfo() {
    if (!this.crowdTableList?.length) return;
    const id = this.group.get('datasource_id').value;
    if (!id) {
      this.group.patchValue({
        datasource_id: this.crowdTableList[0].id,
        crowdTableInfo: this.crowdTableList[0]
      })
    } else {
      const info = this.crowdTableList.find(i => i.id === id) || this.crowdTableList[0];
      this.group.get('crowdTableInfo').setValue(info);
    }
    this.crowdFilter.updateFields();
  }

  appChange() {
    this.crowdFilter?.destroy();
    this.updateCrowdTableInfo();
    // this.group.get('api_namespace').reset();
    this.crowdFilter = new CrowdFilter(this.group, this.commonService, this.fb);
    this.crowdFilter.addFilter('property');
    this.crowdFilter.form.markAsUntouched();
    this.crowdFilter.form.markAsPristine();
  }
}
