import {Component, EventEmitter, Input, OnInit, Output} from '@angular/core';
import {TtI18nBase} from "../../../i18n/tt-i18n.base";
import {I18nService} from "../../../../core/services/i18n.service";
import {Mode} from "../../form-modal.type";
import {DashboardService} from "../../../../core/services/dashboard.service";
import {DashboardChart} from "../../../../interface/dashboard";
import {CommonService} from "../../../../core/services/common.service";
import {FormBuilder, Validators} from "@angular/forms";
import {FormModalService} from "../../form-modal.service";
import {forkJoin} from "rxjs";
import {NzMessageService} from "ng-zorro-antd";
import {validateForm} from "../../../utils/form";
import {DashboardPermission, PermissionName} from "./type";
import {mergeMap} from "rxjs/operators";
import {TrackServerReqService} from "../../../../core/services/track-server-req.service";

@Component({
  selector: 'app-dashboard-form',
  templateUrl: './dashboard-form.component.html',
  styleUrls: ['./dashboard-form.component.less']
})
export class DashboardFormComponent extends TtI18nBase implements OnInit {
  private _visible: boolean = true;
  @Output() visibleChange = new EventEmitter<boolean>();
  @Output() cancel = new EventEmitter<void>();
  @Output() requestError = new EventEmitter<any>();
  @Output() requestSuccess = new EventEmitter<any>();
  @Input() mode: Mode = 'New';
  @Input() chartQuery: any;
  @Input() chartLayout: any;
  @Input() dashboardId: string;
  @Input() chartId: string;
  @Input() set visible (value: boolean) {
    this._visible = value
    if (value) {
      this.initData();
    } else {
      this.form.reset();
    }
  } get visible () {
    return this._visible
  }
  DashboardPermission = DashboardPermission;
  permissions = Object.keys(PermissionName).filter(i => i !== 'maintainer').map(key => ({key, name: PermissionName[key]}))

  title = '';
  allowEdit = true;
  requestLoading = false;
  infoLoading = true;
  chartList: DashboardChart[] = [];
  form = this.fb.group({
    name: ['', Validators.required],
    charts: [],
    defaultPermission: [DashboardPermission.deny],
    staffPermissions: []
  })

  constructor(
    private fb: FormBuilder,
    private msg: NzMessageService,
    private tsr: TrackServerReqService,
    private commonService: CommonService,
    private dashboardService: DashboardService,
    private formModalService: FormModalService,
    protected i18nService: I18nService
  ) {
    super(i18nService)
  }

  ngOnInit(): void {
  }

  initData() {
    this.title = this.i18nText(this.mode === 'Copy' ? 'dashboard.controls.Copy Dashboard' : 'dashboard.controls.Edit Dashboard');
    this.dashboardService.getDashboardPermissions(this.dashboardId).subscribe(v => {
      this.form.patchValue({
        defaultPermission: v.default_priv_type,
        staffPermissions: v.items || []
      })
    })
    this.dashboardService.getDashboardDetail({dashboard_id: this.dashboardId}).subscribe(v => {
      this.chartList = v.charts;
      // this.allowEdit = this.commonService.isSuperman() || v.dashboard.creator === this.commonService.username;
      this.form.patchValue({
        name: this.mode === 'Copy' ? '' : v.dashboard.name,
        charts: v.charts,
      })
    });
  }

  deleteChart(item: DashboardChart) {
    if (this.mode === 'Copy' || !this.allowEdit) {
      return;
    }
    this.dashboardService.deletedChart(item.dashboard_id, item.chart_id).subscribe();
  }
  editChart(item: DashboardChart) {
    this.formModalService.showDashboardChartModal('Edit', null, null, item.dashboard_id, item.chart_id)
      .subscribe(v => {
        if (v.status === 'Success') {
          item.title = v.data.title
        }
      });
  }

  onCancel() {
    this.cancel.emit()
  }
  onOk() {
    validateForm(this.form).subscribe(v => {
      if (!v) {
        return;
      }
      this.requestLoading = true;
      if (this.mode === 'Copy') {
        this.copyDashboard();
      } else {
        this.changeDashboard();
      }
    })
  }

  copyDashboard() {
    const formValue = this.form.getRawValue();
    this.commonService.getDatasetCache().pipe(mergeMap(tables => {
      const inCk = tables.find(i => i.id === this.tsr.currentApp.factTableId)?.in_clickhouse
      return this.dashboardService.copyDashboard(formValue.name, formValue.charts, inCk ? {ext_info: JSON.stringify({"parallelism":8})} : {})
    })).subscribe(v => {
      if (v) {
        this.dashboardService.setDashboardPermission(v, formValue.staffPermissions, formValue.defaultPermission)
        this.msg.success(this.i18nText('tip.success'));
        this.requestSuccess.emit(v)
      } else {
        this.msg.error(this.i18nText('tip.failed'));
        this.requestError.emit();
      }
      this.requestLoading = false;
    }, error => {
      this.requestLoading = false;
      this.msg.error(this.i18nText('tip.failed'));
      this.requestError.emit();
    })
  }

  changeDashboard() {
    const formValue = this.form.getRawValue();
    forkJoin(
      this.dashboardService.renameDashboard(this.dashboardId, formValue.name),
      this.dashboardService.reorderDashboard(formValue.charts),
      // this.dashboardService.setDashboardPermission(this.dashboardId, formValue.staffPermissions, formValue.defaultPermission)
    ).subscribe(v => {
      this.msg.success(this.i18nText('tip.success'));
      this.requestLoading = false;
      this.requestSuccess.emit(formValue);
    }, error => {
      this.msg.error(this.i18nText('tip.failed'));
      this.requestLoading = false;
      this.requestError.emit();
    })
  }


}
