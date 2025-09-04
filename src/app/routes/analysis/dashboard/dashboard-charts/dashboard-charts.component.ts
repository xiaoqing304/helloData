import {AfterViewInit, Component, HostBinding, OnDestroy, OnInit, ViewChild} from '@angular/core';
import {TtI18nBase} from "../../../../shared/i18n/tt-i18n.base";
import {I18nService} from "../../../../core/services/i18n.service";
import {DashboardService} from "../../../../core/services/dashboard.service";
import {ActivatedRoute, Router} from "@angular/router";
import {DashboardChart, DashboardInfo} from "../../../../interface/dashboard";
import {ExploreService} from "../../../../core/services/explore.service";
import {CommonService} from "../../../../core/services/common.service";
import {NzModalService} from "ng-zorro-antd";
import {getChartId} from "../../../../shared/utils/generator";
import {FormModalService} from "../../../../shared/form-modal/form-modal.service";
import {deepCopy} from "@delon/util";
import {AlarmModalService} from "../../../../alarm/alarm-modal.service";
import {SettingsService} from "../../../../core/services/settings.service";
import {DashboardHistory, DashboardHistoryService} from "./dashboard-history.service";
import {Subscription} from "rxjs";
import {dateMoment} from "../../../../shared/tt-chart/chart/utils";
import {relativeTime2Timestamp} from "../../../../shared/utils/unit";
import {EventAnalysisParam, TableFieldParam} from "../../../../interface/query";
import {TableField} from "../../../../interface/base";
import {QueryBuilder} from "../../../explore-analytics/query-builder";
import {TrackServerReqService} from "../../../../core/services/track-server-req.service";
import { DeviceService } from 'src/app/core/services/device.service';
import {getCookie} from "../../../../shared/utils/cookie";
import { ChartsListComponent } from './charts-list/charts-list.component';
import { downloadDataSource } from 'src/app/shared/utils/xlsx';

@Component({
  selector: 'app-dashboard-charts',
  templateUrl: './dashboard-charts.component.html',
  styleUrls: ['./dashboard-charts.component.less'],
  providers: [
    DashboardHistoryService
  ]
})
export class DashboardChartsComponent extends TtI18nBase implements OnInit, AfterViewInit, OnDestroy {

  info: DashboardInfo;
  charts: DashboardChart[] = [];
  originList: DashboardChart[] = [];
  loading = true;
  showForm = false;
  tableIds = [];
  globalFilter: any = null;
  inSplitChart = false;
  dashboardHistory: DashboardHistory[] = []
  historySub: Subscription;
  historyVisible = false;
  hasPermission = false;
  dashboardMenu = []
  dataSource = []
  get activeTime() {
    return this.dashboardHistoryService.current;
  };

  @ViewChild(ChartsListComponent,{static: false})chartList:ChartsListComponent
  @HostBinding('class.is_mobile') get isMobile () {
    return this.deviceService.isMobile;
  }
  constructor(
    protected i18nService: I18nService,
    private activatedRoute: ActivatedRoute,
    private router: Router,
    private tsr: TrackServerReqService,
    private dashboardHistoryService: DashboardHistoryService,
    private dashboardService: DashboardService,
    private exploreService: ExploreService,
    private commonService: CommonService,
    private settingsService: SettingsService,
    private alarmModalService: AlarmModalService,
    private formModalService: FormModalService,
    private deviceService : DeviceService
  ) {
    super(i18nService)
    dashboardHistoryService.init(this.currentID + (this.currentChart || ''))
  }

  ngOnInit(): void {
    this.getDashboardDetail();
    this.getDashboardMenu()
    this.historySub = this.dashboardHistoryService.getChartHistory().subscribe(v => {
      this.dashboardHistory = [...v].reverse();
    })
  }

  ngAfterViewInit() {
    if (!!getCookie('ENV_IDC')) {
      document.documentElement.style.minWidth = document.body.style.minWidth = '800px'
    }
  }

  get exportImg() {
    return `/screenshot_download?id=${this.currentID}&token=${localStorage.getItem('token')}`
  }

  ngOnDestroy() {
    this.historySub.unsubscribe();
  }

  removeHistory(history: DashboardHistory) {
    this.dashboardHistoryService.clearHistory(history)
  }

  clearHistory() {
    this.dashboardHistoryService.clearHistory()
  }

  get allowEdit() {
    return true;
    // return this.commonService.isSuperman() || this.commonService.username === this.info?.creator;
  }

  get currentID() {
    return this.activatedRoute.snapshot.params.id;
  }

  get currentChart() {
    return this.activatedRoute.snapshot.params.chart;
  }

  get isDefaultDashboard() {
    return this.settingsService.getCfg('dashboard')?.[this.tsr.currentApp?.projectScheme] === this.currentID;
  }

  timeDiff(t) {
    return dateMoment(t).fromNow()
  }

  successCount(history: DashboardHistory) {
    return `${history.charts.filter(i => i.status === 'SUCCESS').length}/${history.charts.length}`
  }

  getDashboardDetail() {
    this.loading = true;
    this.dashboardService.getDashboardDetail({dashboard_id: this.currentID})
      .subscribe(v => {
        this.loading = false;
        if (!v) {
          return;
        }
        this.info = v.dashboard;
        this.getPermission();
        this.exploreService.queue.clear();
        const chartId = this.currentChart;
        if (chartId && v.charts.some(i => i.chart_id == chartId)) {
          const splitChart = v.charts.find(i => i.chart_id == chartId);
          const params = this.getChartParams(splitChart);
          const dimCharts = params && params.dims || [];
          this.originList = [splitChart, ...dimCharts.map((i, idx) => {
            const chart = deepCopy(splitChart);
            chart.title += ' 拆分维度: ' + i.alias;
            chart.query_info = this.changeFormJsonGroupBy(chart.query_info, i);
            this.setQueryGroupBy(chart.query_params, i);
            return chart
          })];
          this.inSplitChart = true;
        } else {
          this.inSplitChart = false;
          this.originList = v.charts.map(i => {
            i.query_params.drill_state.cache = true;
            return {...i};
          });
        }
        this.charts = deepCopy(this.originList);
        console.log(this.charts );
        
        this.tableIds = Array.from(new Set(this.charts.map(i => i.query_params.table)));
      }, error => {
        this.loading = false;
        return;
      })
  }

  getPermission() {
    this.dashboardService.getDashboardPermissions(this.currentID).subscribe(v => {
      const now = Date.now();
      this.hasPermission = this.info.creator === this.commonService.username
        || v.items?.some(i => i.username === this.commonService.ldapName && now < i.expire_time.getTime());
    })
  }

  showPermission() {
    this.formModalService.showPermissionModal(this.currentID).subscribe()
  }

  changeFormJsonGroupBy(json, dim): string {
    try {
      const data = JSON.parse(json);
      if (data.EAP) {
        const eap = data.EAP as EventAnalysisParam;
        const field: TableField = {type: dim.field_type, identifier: dim.id, alias: dim.alias};
        eap.dimension.push({field, type: 'dimension'})
      }
      this.setQueryGroupBy(data, dim)
      return JSON.stringify(data)
    } catch (e) {
      console.error(e);
      return json;
    }
  }

  setQueryGroupBy(query, dim) {
    query.drill_state.group_by.push({type: dim.field_type, identifier: dim.id, alias: dim.alias});
    query.drill_state.cache = true;
  }

  getChartParams(chart: DashboardChart) {
    try {
      return JSON.parse(chart.chart_params)
    } catch (e) {
      return {}
    }
  }


  onSubmit(values) {
    if (!values) {
      if (this.globalFilter) {
        this.getDashboardDetail();
      }
      this.globalFilter = null;
      return
    }
    this.dashboardHistoryService.changeTime(Date.now())
    this.dashboardHistoryService.updateFormValue(values);
    this.changeChartsFilter(values);
  }

  changeChartsFilter(values) {
    this.globalFilter = values;
    this.charts = deepCopy(this.originList).map(i => {
      const newParam: DashboardChart = {
        ...i,
        query_params: this.changeQueryTimes(i.query_params, values),
        query_info: this.getChangedFormJson(i, values)
      };
      if (i.query_params.table === values.filter_table_id && values.child_filters?.length) {
        if (!newParam.query_params.drill_state.filter_group?.length) {
          newParam.query_params.drill_state.filter_group = [{
            name: 'A',
            filter: {type: 'logical', operator: 'and', values: null, dim: null, child_filters: []}
          }]
        }
        newParam.query_params.drill_state.filter_group.forEach(group => {
          group.filter.child_filters.push(...values.child_filters)
        })
      }
      if (newParam.query_params.view === 'distribution') {
        newParam.query_params.drill_state.distribute_param.max = null
        newParam.query_params.drill_state.distribute_param.min = null
      }
      return newParam;
    });
    this.showForm = false;
  }

  changeQueryTimes(query, values) {
    return {
      ...query,
      drill_state: {
        ...query.drill_state,
        ...(values.time_compare ? {time_compare: values.time_compare} : {}),
        start: values.start,
        end: values.end,
      },
      // dashboard_filter: true
    }
  }

  setQueryFilter(query, values) {
    if (query.table === values.filter_table_id && values.child_filters?.length) {
      if (!query.drill_state.basic_group) {
        query.drill_state.basic_group = {
          name: 'A',
          filter: {type: 'logical', operator: 'and', values: null, dim: null, child_filters: []}
        }
      }
      query.drill_state.basic_group.filter.child_filters.push(...values.child_filters)
    }
  }

  getChangedFormJson(chart: DashboardChart, values, callback?: (formData) => void): string {
    try {
      const formData = JSON.parse(chart.query_info);
      callback?.(formData);
      if (formData.EAP) {
        const eap = formData.EAP as EventAnalysisParam;
        eap.time = {start: values.start.time, end: values.end.time}
        if (values.child_filters?.length) {
          eap.filters.filter.child_filters.push(...values.child_filters)
        }
        if (values.time_compare) {
          eap.custom.timeCompare = values.time_compare;
        }
      }
      const changed = this.changeQueryTimes(formData, values);
      this.setQueryFilter(changed, values);
      return JSON.stringify(changed);
    } catch (e) {
      return chart.query_info;
    }
  }

  refresh() {
    this.charts = deepCopy(this.originList).map(i => {
      // i.update_time = Date.now();
      // this.dashboardService.updatedChart(i).subscribe();
      i.query_params.drill_state.cache = false;
      return i
    });
    this.showForm = false;
  }

  toggleDefault() {
    this.settingsService.updateCustomSetting('dashboard', {
      ...this.settingsService.getCfg('dashboard'),
      [this.tsr.currentApp.projectScheme]: this.currentID
    }).subscribe()
  }

  copy(): void {
    this.formModalService.showDashboardModal('Copy', this.currentID).subscribe(v => {
      if (v.status === 'Success') {
        this.router.navigate(['/dashboard/' + v.data])
      }
    })
  }

  edit() {
    this.formModalService.showDashboardModal('Edit', this.currentID).subscribe(v => {
      if (v.status === 'Success') {
        this.getDashboardDetail();
      }
    })
  }

  delete() {
    this.router.navigate(['/dashboard']);
    this.dashboardService.deletedDashboard(this.currentID).subscribe();
  }

  pushReport() {
    this.alarmModalService.showReporterFormModal({
      dashboard: this.currentID,
      dashboardName: this.info.name
    }).subscribe(v => {

    })
  }

  close() {
    this.historyVisible = false;
  }

  switchHistory(history: DashboardHistory) {
    this.dashboardHistoryService.changeTime(history.time);
    let values = this.globalFilter = history.formValue;
    this.charts = deepCopy(this.originList).map(i => {
      const ch = history.charts.find(ch => ch.id === i.chart_id)
      if (!ch) {
        return i;
      }
      values = {
        ...values,
        start: {
          desc: dateMoment(ch.start).format('YYYY-MM-DD HH:mm:ss'),
          originalDesc: i.query_params.drill_state.start?.desc,
          time: ch.start
        },
        end: {
          desc: dateMoment(ch.end).format('YYYY-MM-DD HH:mm:ss'),
          originalDesc: i.query_params.drill_state.end?.desc,
          time: ch.end
        },
      }
      const newParam: DashboardChart = {
        ...i,
        query_params: this.changeQueryTimes(i.query_params, values),
        query_info: this.getChangedFormJson(i, values, (formData) => {
          try {
            if (formData.EAP) {
              const eap = formData.EAP as EventAnalysisParam;
              eap.time = {start: ch.start, end: ch.end}
            }
            formData.query_params.drill_state.cache = true;
          } catch (e) {
          }
        })
      };
      newParam.query_params.drill_state.cache = true;
      if (i.query_params.table === values.filter_table_id && values.child_filters?.length) {
        if (!newParam.query_params.drill_state.filter_group?.length) {
          newParam.query_params.drill_state.filter_group = [{
            name: 'A',
            filter: {type: 'logical', operator: 'and', values: null, dim: null, child_filters: []}
          }]
        }
        newParam.query_params.drill_state.filter_group.forEach(group => {
          group.filter.child_filters.push(...values.child_filters)
        })
      }
      if (newParam.query_params.view === 'distribution') {
        newParam.query_params.drill_state.distribute_param.max = null
        newParam.query_params.drill_state.distribute_param.min = null
      }
      return newParam;
    });
  }

  getDashboardMenu(){
    this.dashboardService.listDashboard({fetch_all: 1}, true).subscribe(v => {
      const basic = {
        label: "基本概览",
        children:[{label:'基本概览',value:`/dashboard/${this.tsr.currentApp.projectScheme}-basic`,}]
      }
      const publicDashboard = {
        label: "公共看板",
        children: []
      }
      const myDashboard = {
        label: "我的看板",
        children: []
      };
      v.forEach(item => {
        if (item.dashboard_id === `${this.tsr.currentApp.projectScheme}-basic`) {
          return;
        }
        const menu = {
          label: item.name,
          value: '/dashboard/' + item.dashboard_id
        };
        if (item.creator === this.commonService.username) {
          myDashboard.children.push(menu)
        } else {
          publicDashboard.children.push(menu)
        }
      })

      this.dashboardMenu  = [basic, myDashboard, publicDashboard];
    })
  }

  changeDashboard(url:string){
    if (url) {
      this.router.navigateByUrl(url)
    }
  }

  downloadXLSX(){
    const dataArr = this.chartList.getChartData().map((chart,index) =>{
      return {
        ...chart,
        title:this.charts.find((_,inx)=> index === inx).title
      }
    })
    dataArr.forEach((data,index) => {
      downloadDataSource(data.title, 'xlsx', data.dataSource, this.settingsService.xAxisTimeBase, false)
    });
  }
}
