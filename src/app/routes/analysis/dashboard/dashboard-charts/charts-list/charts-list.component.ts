import {Component, HostBinding, Input, OnDestroy, OnInit, QueryList, ViewChildren} from '@angular/core';
import {ChartItemComponent} from "../../../../../shared/chart-item/chart-item.component";
import {DashboardChart, DashboardInfo} from "../../../../../interface/dashboard";
import {I18nService} from "../../../../../core/services/i18n.service";
import {TtI18nBase} from "../../../../../shared/i18n/tt-i18n.base";
import {CdkDragDrop, moveItemInArray} from "@angular/cdk/drag-drop";
import {noop} from "rxjs";
import {DashboardService} from "../../../../../core/services/dashboard.service";
import {AlarmExtras} from "../../../../../alarm/alarm.type";
import {AlarmModalService} from "../../../../../alarm/alarm-modal.service";
import {AlarmService} from "../../../../../alarm/alarm.service";
import {FormModalService} from "../../../../../shared/form-modal/form-modal.service";
import {dateMoment} from "../../../../../shared/tt-chart/chart/utils";
import {CommonService} from "../../../../../core/services/common.service";
import {getTimeColFromQuery} from "../../../../../shared/utils/preprocess";
import {TrackServerReqService} from "../../../../../core/services/track-server-req.service";
import {EventAnalysisParam} from "../../../../../interface/query";
import { DeviceService } from 'src/app/core/services/device.service';

@Component({
  selector: 'app-charts-list',
  templateUrl: './charts-list.component.html',
  styleUrls: ['./charts-list.component.less']
})
export class ChartsListComponent extends TtI18nBase implements OnInit {

  private LOAD_COUNT = 2;
  private chartList: DashboardChart[] = [];
  private currentQueryList: ChartItemComponent[] = [];
  private timer: any;
  chartsData = []
  @Input() notInSplit: boolean = true;
  @Input() allowEdit: boolean = true;
  @Input() info: DashboardInfo;
  @Input() set charts(v: DashboardChart[]) {
    if (this.chartList !== v) {
      this.chartList = v || [];
      clearTimeout(this.timer);
      this.timer = setTimeout(() => this.startLoad(), 300)
    }
  } get charts() {
    return this.chartList;
  }
  @ViewChildren(ChartItemComponent) comps: QueryList<ChartItemComponent>
  @HostBinding('class.is_mobile') get isMobile () {
    return this.deviceService.isMobile;
  }
  constructor(
    protected i18nService: I18nService,
    private tsr: TrackServerReqService,
    private dashboardService: DashboardService,
    private formModalService: FormModalService,
    private commonService: CommonService,
    private alarmModalService: AlarmModalService,
    private alarmService: AlarmService,
    private deviceService: DeviceService,
  ) {
    super(i18nService)
  }

  ngOnInit(): void {
  }

  get isTantan() {
    return this.commonService.corp === 'tantan'
  }

  jumpUrl(chart: DashboardChart): string {
    const path = chart.query_info.includes(`"EAP":`) ? `/explore-analytics/${this.getEventAnalyticsType(chart)}/${this.tsr.appId}` : '/analysis/explore';
    return path + '?chart_id=' + chart.chart_id + '&dashboard_id=' + this.info?.dashboard_id + '&type=dashboard'
     + (this.notInSplit ? '' : '&group_by=' + encodeURIComponent(JSON.stringify(chart.query_params.drill_state.group_by
        .map(({alias, identifier, type}) => ({alias, identifier, type})))));
  }

  getEventAnalyticsType(chart: DashboardChart): EventAnalysisParam['source'] {
    try {
      return JSON.parse(chart.query_info).EAP.source || 'event'
    } catch (e) {
      return 'event'
    }
  }

  startLoad() {
    const comps = this.comps.toArray();
    this.currentQueryList = comps;
    [...Array(this.info.extInfo?.parallelism || this.LOAD_COUNT)].forEach(() => {
      this.loadNext();
    })
  }

  timeDiff(t) {
    const m = dateMoment(t);
    const now = dateMoment();
    if (dateMoment(t).add(7, 'd').isAfter(now)) {
      return dateMoment(t).fromNow()
    } else {
      return m.format('YYYY-MM-DD HH:mm:ss')
    }
  }

  loadNext() {
    this.currentQueryList.shift()?.loadData();
  }

  refresh(chartComp: ChartItemComponent, chart: DashboardChart) {
    // chart.update_time = Date.now();
    // this.dashboardService.updatedChart(chart).subscribe()
    chartComp.tab.queryParam.drill_state.cache = false
    chartComp.param.query_params.drill_state.cache = false
    chartComp.loadData();
  }

  /**
   * @param chartId 需要删除的chart id
   */
  deleteChart(chart: DashboardChart, index: number) {
    /** 硬删除模式, 软删除模式可以改成更改对应status字段为0 */
    this.charts = this.chartList.filter(i => i !== chart);
    this.dashboardService.deletedChart(this.info.dashboard_id, chart.chart_id).subscribe();
  }

  edit(chart: DashboardChart) {
    this.formModalService.showDashboardChartModal('Edit', null, null, chart.dashboard_id, chart.chart_id)
      .subscribe(v => {
        if(v.status === 'Success') {
          this.dashboardService.getDashboardDetail({dashboard_id: chart.dashboard_id}).subscribe(v => {
            Object.assign(chart, v.charts.find(i => i.chart_id === chart.chart_id) || {})
          })
        }
      })
  }

  dragStyle(item: DashboardChart, index: number) {
    const width = 100 / 24 * +item.chart_size + '%'
    return {
      float: 'left',
      width
    }
  }

  /** 拖动更新顺序 */
  drop(event: {list: DashboardChart[]}) {
    this.charts.splice(0, this.charts.length, ...event.list);
    this.dashboardService.reorderDashboard(this.charts).subscribe(noop);
  }

  hasSplitDims (chart: DashboardChart) {
    try {
      const dims = JSON.parse(chart.chart_params).dims
      return dims.length && this.dashboardService.hasSplitDimsViewType(this.getView(chart))
    } catch (e) {
      return false
    }
  }

  showAlarmModal (item: DashboardChart) {
    const compareTime = item.query_params.drill_state.time_compare?.desc;
    const timeCol = getTimeColFromQuery(item.query_params);
    const groupBy = !!item.query_params.drill_state.group_by.filter(i => !['__day__', '__hour__', timeCol].includes(i.alias)).length
    const extras: AlarmExtras = {
      group_by: groupBy,
      chart: item.chart_id,
      dashboard: item.dashboard_id,
      metric_type: 'compare_original',
      has_compare: !!compareTime,
      compare_desc: compareTime
    }
    this.alarmModalService.showAlarmFormModal({
      mode: 'New',
      metricName: item.title,
      metricLocation: location.pathname + `?id=${item.dashboard_id}&name=${this.info.name}`,
      query: extras,
      compareOptions: [
        {label: '当前指标', value: 'compare_original'},
        ...(!!compareTime ? [
          {label: `${compareTime} 百分比`, value: 'compare_percent'},
          {label: `${compareTime} 差值`, value: 'compare_diff'},
        ] : [])
      ]
    }).subscribe()
  }

  hasAlarmRecords(item: DashboardChart) {
    const data = {
      chartId: item.chart_id,
      dashboardId: item.dashboard_id
    }
    return this.alarmService.hasAlarm(data)
  }

  alarmRecords(item: DashboardChart) {
    const data = {
      chartId: item.chart_id,
      dashboardId: item.dashboard_id
    }
    return this.alarmService.getRecords(data)
  }
  showRecords (id) {
    this.alarmModalService.showRecordsModal(id).subscribe()
  }

  getView(item: DashboardChart) {
    try {
      return JSON.parse(item.query_info).view
    } catch (e) {
      return item.query_params.view;
    }
  }

  formatTooltipContent(chart : DashboardChart){
    return JSON.parse(chart.chart_params)?.description
  }

  getChartData(){
    return this.chartsData = this.comps.map(com =>{
      return com.getChartDataSource()
    })
  }
}
