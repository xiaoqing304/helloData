import {
  Component,
  ElementRef,
  EventEmitter,
  Input,
  OnDestroy,
  OnInit,
  Optional,
  Output,
  ViewChild
} from '@angular/core';
import {ExploreService, Tab} from "../../core/services/explore.service";
import {forkJoin, Observable, of, Subscription} from "rxjs";
import {InputBoolean} from "ng-zorro-antd";
import {ViewStyle} from "../../interface/base";
import {DashboardChart} from "../../interface/dashboard";
import {fixBasicGroupFilterDuplicate, getValid} from "../utils/unit";
import {CommonService} from "../../core/services/common.service";
import {DashboardHistoryService} from "../../routes/analysis/dashboard/dashboard-charts/dashboard-history.service";
import {EventAnalysisParam} from "../../interface/query";
import {QueryBuilder} from "../../routes/explore-analytics/query-builder";
import {MetaService} from "../../core/services/meta.service";
import {TrackServerReqService} from "../../core/services/track-server-req.service";
import {mergeMap, tap} from "rxjs/operators";
import { TimeOverride } from 'src/app/interface/cohort';
import {getCookie, inScreenshot} from "../utils/cookie";

@Component({
  selector: 'app-chart-item',
  templateUrl: './chart-item.component.html',
  styleUrls: ['./chart-item.component.less']
})
export class ChartItemComponent implements OnInit, OnDestroy {

  param: DashboardChart;
  @Input() set chartParam(param: DashboardChart) {
    this.param = param;
  }

  get chartParam() {
    return this.param
  }
  @Input() height: number;
  @Input() @InputBoolean() disabledTitle: boolean;
  @Output() viewUpdated = new EventEmitter();
  @Output() chartClick = new EventEmitter()
  @ViewChild('chartContainer', {static: false}) chartContainer: ElementRef;
  tab: Tab = {
    loading: true,
    is_success: 'READY',
    task_percent: null,
    wait_message: null,
    chart: null, // 图表类型不同，chart值不同
    chartOriginData: null,
    subscription: null,
    queryId: null, // get_chart_data 请求body
    queryParam: null, // query_chart 请求body
    formData: null, // form原始数据
    formCache: null, // 用户操作form后缓存
    shortUrl: null,
    showPercent: false,
    queryDuration: 0,
  };
  // 推送截图时完全展示
  heightEllipsis = true;
  ellPointerVisible = false;
  dataTs: number;
  querySub: Subscription;

  constructor(
    private tsr: TrackServerReqService,
    private metaService: MetaService,
    private exploreService: ExploreService,
    private commonService: CommonService,
    @Optional() private dashboardHistoryService: DashboardHistoryService,
  ) {
  }

  ngOnInit(): void {
  }

  get autoHeight() {
    if (this.height && this.heightEllipsis) {
      return this.height + 'px';
    } else {
      return null;
    }
  }

  ngOnDestroy() {
    if (this.tab) {
      this.exploreService.delayCancelQuery(this.tab.queryId).subscribe();
    }
    this.querySub?.unsubscribe();
    this.tab.subscription?.unsubscribe();
  }

  initParam(): Observable<any> {
    let formData = this.param.query_params;
    let queryParam = this.param.query_params;
    try {
      formData = this.param.query_info ? JSON.parse(this.param.query_info) : formData;
      fixBasicGroupFilterDuplicate(formData)
      queryParam = formData?.view === ViewStyle.distribution || !this.param.query_info ? fixBasicGroupFilterDuplicate(this.param.query_params) : getValid(formData);
      queryParam.drill_state.cache = this.tab.queryParam ? this.tab.queryParam.drill_state.cache : this.param.query_params.drill_state.cache;
      const chart_params = this.getChartParams(this.param)
      if ((chart_params as Object).hasOwnProperty('try_spark')) {
        queryParam.drill_state.trySpark = chart_params['try_spark']
      }
    } catch (e) {
      console.error(e);
    }

    const tab: Tab = {
      loading: true,
      is_success: this.chartParam ? 'READY' : "FAILED",
      task_percent: null,
      wait_message: null,
      chart: null, // 图表类型不同，chart值不同
      chartOriginData: null,
      subscription: null,
      queryId: null, // get_chart_data 请求body
      queryParam: {...queryParam, view: this.chartParam?.queryView || formData?.view || queryParam?.view}, // query_chart 请求body
      formData, // form原始数据
      formCache: null, // 用户操作form后缓存
      shortUrl: null,
      showPercent: false,
      queryDuration: 0,
    }

    if (formData?.EAP) {
      const eap = formData.EAP as EventAnalysisParam;
      return forkJoin([
        this.metaService.getTableInfo(this.tsr.currentApp.factTableId),
        this.commonService.getDimensionCache({table_id: '' + this.tsr.currentApp.factTableId}),
      ]).pipe(mergeMap(([t, f]) => {
        const queryBuilder = new QueryBuilder(this.commonService, t, f);
        return queryBuilder.createParams(eap, !tab.queryParam?.drill_state?.cache).pipe(tap(param => {
          tab.queryParam = param;
          queryBuilder.setShareDetail(tab.queryParam, eap, formData.projectId)
          this.tab = tab;
          this.updateHistory();
        }))
      }))
    } else {
      this.tab = tab;
      this.updateHistory();
      return of(1);
    }
  }

  get chartView(): ViewStyle {
    let view;
    try {
      view = JSON.parse(this.param.query_info).view
    } catch (e) {
    }
    view = view || this.tab.queryParam.view as string;
    return view.startsWith('geo') ?
      (view.endsWith('trend') ? ViewStyle.geo_trend : ViewStyle.geo)
      : view
  }

  get showPercent() {
    try {
      return JSON.parse(this.param.chart_params).compare_percent;
    } catch (e) {
      return false
    }
  }

  loadData() {
    this.initParam().subscribe(() => {
      if (!this.tab?.queryParam) {
        this.viewUpdated.emit();
        return;
      }
      this.dataTs = null;
      this.tab.loading = true;
      this.tab.task_percent = 0;
      this.tab.showPercent = this.showPercent;
      this.tab.is_success = 'READY';
      this.querySub?.unsubscribe();
      this.tab.subscription?.unsubscribe();
      this.tab.subscription = this.exploreService.exploreChart(this.tab.queryParam)
        .subscribe(
          res => {
            if (!res) {
              this.failed();
              return;
            }
            this.tab.queryId = res.query_id;
            if (res.status === 'processing') {
              this.tab.wait_message = res.msg;
              this.tab.task_percent = res.progress;
            } else if (res.status === 'success') {
              this.tab.wait_message = '';
              this.tab.task_percent = 100;
              this.tab.is_success = 'SUCCESS';
              this.tab.chartOriginData = res;
              this.dataTs = res?.result_timestamp;
              this.tab.loading = false;
              this.viewUpdated.emit();
              this.updateHistory();
            } else {
              this.failed();
            }
          },
          err => this.failed()
        )
      this.updateHistory();
    }, error => {
      console.log(error);
      this.tab.loading = false;
      this.tab.is_success = 'FAILED';
      this.viewUpdated.emit();
    });
  }

  updateHistory() {
    this.dashboardHistoryService?.updateChart({
      id: this.chartParam.chart_id,
      name: this.chartParam.title,
      status: this.tab.is_success,
      start: this.tab.queryParam.drill_state.start.time,
      end: this.tab.queryParam.drill_state.end.time,
    })
  }

  cancelQuery() {
    this.exploreService.delayCancelQuery(this.tab.queryId).subscribe();
    this.failed();
  }

  failed() {
    this.tab.subscription?.unsubscribe();
    this.tab.loading = false;
    this.tab.is_success = 'FAILED';
    this.viewUpdated.emit();
    this.updateHistory();
  }

  onChartViewUpdated() {
    setTimeout(() => {
      // 滚动区域高度大于指定高度时展示，或展开状态始终展示
      this.ellPointerVisible = (!this.heightEllipsis && this.ellPointerVisible) ||
        (this.height && this.heightEllipsis && this.chartContainer.nativeElement.scrollHeight > this.height)
    })
  }

  toggleEllipsis() {
    this.heightEllipsis = !this.heightEllipsis;
    setTimeout(() => this.viewUpdated.emit())
  }

  onPlotClick(time:TimeOverride){
    this.chartClick.emit(time)
  }

  getChartParams(chart: DashboardChart) {
    try {
      return JSON.parse(chart.chart_params)
    } catch (e) {
      return {}
    }
  }

  getChartDataSource(){
    return this.tab.chartOriginData
  }
}
