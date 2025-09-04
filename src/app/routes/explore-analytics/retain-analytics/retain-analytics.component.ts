import {Component, HostBinding, OnInit} from '@angular/core';
import {FormGroup} from "@angular/forms";
import {TrackServerReqService} from "../../../core/services/track-server-req.service";
import {ChartState, Filter, ViewStyle} from "../../../interface/base";
import {RetainAnalyticsService} from "./retain-analytics.service";
import {ExploreService} from "../../../core/services/explore.service";
import {Subscription} from "rxjs";
import {DashboardChart} from "../../../interface/dashboard";
import {EventFieldsService} from "../event-fields.service";
import {ActivatedRoute} from "@angular/router";
import {DashboardService} from "../../../core/services/dashboard.service";
import {NzModalService, NzNotificationService} from "ng-zorro-antd";
import {FormModalService} from "../../../shared/form-modal/form-modal.service";
import {fixFilterData} from "../../../shared/utils/unit";
import {LoadState} from "../../../interface/response";
import { dateMoment } from 'src/app/shared/tt-chart/chart/utils';
import { DeviceService } from 'src/app/core/services/device.service';

@Component({
  selector: 'app-retain-analytics',
  templateUrl: './retain-analytics.component.html',
  styleUrls: ['./retain-analytics.component.less'],
  providers: [
    RetainAnalyticsService
  ]
})
export class RetainAnalyticsComponent implements OnInit {

  querySub: Subscription;
  filters: Filter[] = [];
  chartId: string;
  dashboardId: string;
  dashboardChart: DashboardChart;
  LoadState = LoadState;
  hitCache :boolean = false
  timeStamp = ''
  @HostBinding('class.is_mobile') get isMobile () {
    return this.deviceService.isMobile;
  }
  chartResult = false
  constructor(
    private trackServerReqService: TrackServerReqService,
    private eventFieldsService: EventFieldsService,
    private retainAnalyticsService: RetainAnalyticsService,
    private activatedRoute: ActivatedRoute,
    private dashboardService: DashboardService,
    private nzNotificationService: NzNotificationService,
    private nzModalService: NzModalService,
    private deviceService:DeviceService
  ) {
    this.querySub = retainAnalyticsService.queryChange
      .subscribe(v => {
        this.queryFromUrl();
      })
      this.retainAnalyticsService.fromDashboard.subscribe(v => {
        this.dashboardChart = v;
        this.query()
      })
      if (retainAnalyticsService.queryKey) {
        this.queryFromUrl()
      }
  }

  ngOnInit(): void {
    this.filterGroup.valueChanges.subscribe(v => {
      this.filters = fixFilterData(v)?.child_filters || [];
    })

  }

  ngOnDestroy() {
    this.querySub.unsubscribe();
  }

  get trend() {
    return this.retainAnalyticsService.trendData
  }
  get curTab() {
    return this.retainAnalyticsService.chartData
  }
  get tableData() {
    return this.retainAnalyticsService.tableData
  }

  get state() {
    return this.retainAnalyticsService.state;
  }

  get form() {
    return this.retainAnalyticsService.form;
  }

  get checked() {
    return this.retainAnalyticsService.checked;
  }

  get filterGroup() {
    return this.form.get('filters.filter') as FormGroup;
  }

  get tableId() {
    return this.trackServerReqService.currentApp.factTableId;
  }

  get isHorizontal() {
    return this.deviceService.isHorizontal;
  }
  // get showResolution() {
  //   return showResolution(this.form.getRawValue())
  // }

  get queryKey() {
    return this.retainAnalyticsService.queryKey
  }

  private sTimer;
  private firstSuccess = false;
  formatter = (value: number) => value > 0 ? `第 ${value}` : '';
  parser = (value: string) => value.replace('第 ', '');


  query(notShare?: boolean) {
    this.chartResult = true
    this.retainAnalyticsService.setData({
      subscription: this.retainAnalyticsService.query(notShare)
      .subscribe(v => {
        this.hitCache = v.cached_result
        this.timeStamp = (v.cached_result ? '缓存时间：' + dateMoment(v.result_timestamp).format('YYYY-MM-DD HH:mm:ss') + '，' : '') + '清除缓存，强制刷新'
      }, err => {
         if (err === 'invalid') {
           this.nzNotificationService.error('请选择时间', '')
         }
         console.error(err);
       })
    })
  }


  refresh() {
    this.retainAnalyticsService.refresh()
  }

  viewChange() {
    this.retainAnalyticsService.updateState();
    if (this.curTab.chartOriginData) {
      this.retainAnalyticsService.changeState(LoadState.Initial);
      this.query();
    }
  }

  chartStateChange(state) {
    this.form.get('state').setValue(state)
    this.checkedChange(state);
    this.retainAnalyticsService.updateTrendData();
  }

  cancelQuery() {
    this.retainAnalyticsService.cancelQuery()
  }

  checkedChange(state: ChartState) {
    this.retainAnalyticsService.setData({formData: {...this.curTab.formData, EAP: this.form.getRawValue()}})
  }

  pin(newChart?: boolean) {
    this.nzModalService.confirm({
      nzTitle: '选择图表类型',
      nzContent: '保存到看板中时展示的图表类型为：',
      nzOkText: '趋势图',
      nzOkType: 'default',
      nzCancelText: '留存表',
      nzOnCancel: () => {
        this.retainAnalyticsService.pin(newChart)
      },
      nzOnOk: () => {
        this.retainAnalyticsService.pin(newChart, true)
      }
    })
  }

  readonly ViewStyle = ViewStyle;

  private queryFromUrl() {
    this.retainAnalyticsService.getQueryDetail().subscribe(v => this.query(true))
  }
}
