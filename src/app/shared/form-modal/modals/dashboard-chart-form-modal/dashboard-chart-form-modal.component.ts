import {Component, EventEmitter, HostBinding, Input, OnInit, Output, TemplateRef, ViewChild} from '@angular/core';
import {Mode} from "../../form-modal.type";
import {FormBuilder, FormGroup, Validators} from "@angular/forms";
import {DashboardService} from "../../../../core/services/dashboard.service";
import {Func, TableField} from "../../../../interface/base";
import {getDimensionType} from "../../../utils/dictionary";
import {validateForm} from "../../../utils/form";
import {NzMessageService, NzModalService} from "ng-zorro-antd";
import {getChartId} from "../../../utils/generator";
import {CommonService} from "../../../../core/services/common.service";
import {DashboardChart} from "../../../../interface/dashboard";
import {deepCopy} from "@delon/util";
import {forkJoin, throwError} from "rxjs";
import {TtI18nBase} from "../../../i18n/tt-i18n.base";
import {I18nService} from "../../../../core/services/i18n.service";
import {DashboardTransferComponent} from "../../../dashboard-transfer/dashboard-transfer.component";
import {ChartQuery} from "../../../../interface/query";
import {ExploreService} from "../../../../core/services/explore.service";
import {fixBasicGroupFilterDuplicate, getValid} from "../../../utils/unit";
import {map, mergeMap} from "rxjs/operators";
import {QueryBuilder} from "../../../../routes/explore-analytics/query-builder";
import {TrackServerReqService} from "../../../../core/services/track-server-req.service";
import {MetaService} from "../../../../core/services/meta.service";
import {DeviceService} from "../../../../core/services/device.service";

@Component({
  selector: 'app-dashboard-chart-form-modal',
  templateUrl: './dashboard-chart-form-modal.component.html',
  styleUrls: ['./dashboard-chart-form-modal.component.less']
})
export class DashboardChartFormModalComponent extends TtI18nBase implements OnInit {
  private _visible: boolean = true;
  @Output() visibleChange = new EventEmitter<boolean>();
  @Output() cancel = new EventEmitter<void>();
  @Output() requestError = new EventEmitter<any>();
  @Output() requestSuccess = new EventEmitter<void>();
  @Input() mode: Mode = 'New';
  @Input() chartQuery: ChartQuery;
  @Input() chartLayout: any;
  @Input() dashboardId: string;
  @Input() chartId: string;
  @Input() set visible (value: boolean) {
    this._visible = value
    if (value) {
      this.formDataInit()
    } else {
      this.formReset()
    }
  } get visible () {
    return this._visible
  }
  @ViewChild('nameRef', {static: false}) nameRef: TemplateRef<any>;
  @ViewChild(DashboardTransferComponent, {static: false}) transferComp: DashboardTransferComponent;

  title = '保存图表到看板';
  allowEdit = true;
  requestLoading = false;
  infoLoading = true;
  newDashboardName = '';
  newDashboardLoading = false;
  sourceChartInfo: DashboardChart;
  form: FormGroup;
  filterFns = [
    (t: TableField) => (t.data_type !== 'double' && t.groupable) ||
      ['metric', 'funnel'].includes(getDimensionType(t.field_type)),
    (t: TableField) => this.chartQuery?.drill_state?.group_by?.length ?
      this.chartQuery?.drill_state?.group_by.every(i => i.alias !== t.alias) : true
  ]
  @HostBinding('class.is_mobile') get isMobile () {
    return this.deviceService.isMobile;
  }
  constructor(
    private deviceService: DeviceService,
    private fb: FormBuilder,
    private msg: NzMessageService,
    private tsr: TrackServerReqService,
    private metaService: MetaService,
    private commonService: CommonService,
    private dashboardService: DashboardService,
    private exploreService: ExploreService,
    private nzModalService: NzModalService,
    protected i18nService: I18nService
  ) {
    super(i18nService)
    this.formInit();
  }

  ngOnInit(): void {
  }

  get username() {
    return this.commonService.username;
  }

  get allowSplitDim() {
    return this.dashboardService.hasSplitDimsViewType(this.chartQuery?.view);
  }

  formInit() {
    this.form = this.fb.group({
      title: ['', Validators.required],
      sample: [false],
      dashboardIds: [[], Validators.required],
      chartSize: [12, Validators.required],
      dimensions: [[]],
      description:['']
    });
  }

  formDataInit() {
    if (this.dashboardId && this.chartId) {
      this.dashboardService.getChartInfo(this.dashboardId, this.chartId).subscribe(v => {
        if (!v) {
          this.msg.error('图表不存在');
          this.requestError.emit();
          return;
        }
        // this.allowEdit = this.commonService.isSuperman() || v.creator === this.username;
        this.sourceChartInfo = v;
        const chartParam = this.getExtraChartParam();
        if (!this.chartQuery) {
          this.chartQuery = {...v.query_params, query_info: v.query_info};
        }
        if (!this.chartLayout) {
          this.chartLayout = {showPercent: !!chartParam?.compare_percent}
        }
        this.filterFns = [...this.filterFns];
        this.form.patchValue({
          title: v.title,
          sample: !!v.query_params.drill_state?.sample,
          dashboardIds: [this.dashboardId],
          chartSize: v.chart_size,
          dimensions: chartParam.dims || [],
          description: chartParam.description || ''
        })
        this.infoLoading = false;
      })
    } else {
      this.dashboardService.listDashboard({fetch_all: 0}).subscribe(v => {
        const id = v?.find(i => i.creator === this.commonService.username)?.dashboard_id;
        const formData: any = {
          title: this.chartQuery?.view + ' ' + (this.chartQuery?.drill_state.aggregators?.[0]?.aggregator_title || ''),
          dashboardIds: id ? [id] : []
        }
        this.filterFns = [...this.filterFns];
        this.form.patchValue(formData);
        this.infoLoading = false;
      })
    }
  }

  getExtraChartParam() {
    try {
      return JSON.parse(this.sourceChartInfo.chart_params) || {}
    } catch (e) {
      return {}
    }
  }

  formReset() {
    this.form.reset({sample: true, dashboardIds: [], chartSize: 12})
  }
  visibleChangeHandler(val){
    this.visible = val
    this.visibleChange.emit(val)
    if (!val) this.cancel.emit()
  }
  okHandler() {
    this.requestLoading = true
    validateForm(this.form).subscribe(valid => {
      if (!valid) {
        this.msg.error('表单填写有误')
        this.requestLoading = false
        return
      }
      if (this.sourceChartInfo && this.mode === 'Edit') {
        this.changeDashboardChart();
      } else {
        this.addToDashboardList();
      }
    })
  }

  changeDashboardChart() {
    const list = this.form.get('dashboardIds').value;
    forkJoin(list.map(id => {
      if (id === this.dashboardId) {
        const param = {
          ...this.sourceChartInfo,
          ...this.getChartParam(this.dashboardId, this.chartId),
          update_time: Date.now()
        }
        delete param.layout_order;
        return this.updateChart(param);
      } else {
        return this.addChart(id)
      }
    })).subscribe(v => {
      this.requestSuccess.emit(this.form.getRawValue())
      this.msg.success('操作成功');
      this.requestLoading = false
    }, error => {
      console.log(error);
      this.requestLoading = false
      this.requestError.emit()
    })
    this._visible = false
  }

  addToDashboardList() {
    const list = this.form.get('dashboardIds').value;
    forkJoin(list.map(i => this.addChart(i))).subscribe(v => {
      this.requestLoading = false
      this.msg.success('操作成功');
      this.requestSuccess.emit(this.form.getRawValue())
    }, error => {
      this.requestLoading = false
      this.requestError.emit()
    })
  }

  updateChart(params) {
    return this.fixChartParams(params).pipe(mergeMap(v => this.dashboardService.updatedChart(v)))
  }

  fixChartParams(chartParam) {
    try {
      const formData = JSON.parse(chartParam.query_info) as ChartQuery;
      if (formData.EAP) {
        return forkJoin([
          this.metaService.getTableInfo(this.tsr.currentApp.factTableId),
          this.commonService.getDimensionCache({table_id: '' + this.tsr.currentApp.factTableId}),
        ]).pipe(
          mergeMap(([a, b]) => new QueryBuilder(this.commonService, a, b).createParams(formData.EAP)),
          mergeMap(v => this.exploreService.fixQuery(v)),
          map(v => ({...chartParam, query_params: this.exploreService.adapterTimeQueryParam(v)}))
        )
      }
      fixBasicGroupFilterDuplicate(formData);
      return this.exploreService.fixQuery(getValid(formData)).pipe(map(v => {
        v.drill_state.sample = chartParam.query_params.drill_state.sample;
        v.drill_state.aggregators = chartParam.query_params.drill_state.aggregators;
        chartParam.query_params = this.exploreService.adapterTimeQueryParam(Object.assign(chartParam.query_params, v));
        return chartParam;
      }))
    } catch (e) {
      console.error(e);
      return throwError('错误')
    }
  }

  addChart(dashboardId) {
    const chartParam = this.getChartParam(dashboardId);
    return this.fixChartParams(chartParam)
      .pipe(mergeMap(v => this.dashboardService.addChart(v)));
  }

  getChartParam(dashboardId: string, chartId?: string) {
    const formValue = this.form.getRawValue();
    const queryParams = deepCopy(this.chartQuery);
    queryParams.drill_state.sample = formValue.sample;
    queryParams.drill_state.aggregators = queryParams.drill_state.aggregators?.map(item => {
      if (item.func === Func.Percentile) {
        return {...item, percent_num: typeof item.percent_num === "number" ? [item.percent_num] : item.percent_num}
      } else {
        return {...item, percent_num: null}
      }
    })

    return {
      title: formValue.title.trim(),
      view: this.chartQuery.view,
      status: 1,
      dashboard_id: dashboardId,
      chart_id: chartId || getChartId(this.username),
      chart_size: formValue.chartSize,
      query_params: queryParams, // 请求图表数据的Body
      chart_params: JSON.stringify({dims: formValue.dimensions, compare_percent: this.chartLayout?.showPercent,description:formValue.description}), // 图表其他元数据信息 JSON字符串 {dim: 分拆维度 Field[], compare_percent: 对比展示百分比 boolean}
      query_info: typeof this.chartQuery.query_info === 'string' ? this.chartQuery.query_info : JSON.stringify(this.chartQuery.query_info), // 表单原始数据，历史问题 先保留
      ...(!chartId ? {
        create_time: Date.now(),
        update_time: Date.now()
      } : {})
    }
  }

  createNewDashboard() {
    this.newDashboardLoading = true;
    this.nzModalService.create({
      nzTitle: '新建看板',
      nzContent: this.nameRef,
      nzOnOk: () => {
        const name = this.newDashboardName?.trim();
        if (name) {
          this.metaService.getTableInfo(this.tsr.currentApp.factTableId).pipe(mergeMap(table =>
            this.dashboardService.newDashboard(name, table.in_clickhouse ? {ext_info: JSON.stringify({"parallelism":8})} : {})))
          .subscribe(v => {
            this.transferComp.initList();
            const ids = this.form.get('dashboardIds').value;
            if (ids?.length) {
              this.form.patchValue({dashboardIds: [...ids, v]})
            } else {
              this.form.patchValue({dashboardIds: [v]})
            }
            this.newDashboardName = '';
            this.newDashboardLoading = false;
          }, error => {
            this.newDashboardLoading = false;
          })
        }
      },
      nzOnCancel: () => {
        this.newDashboardLoading = false;
      }
    })
  }
}
