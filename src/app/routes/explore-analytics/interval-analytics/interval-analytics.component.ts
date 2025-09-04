import { Component, HostBinding, OnInit } from '@angular/core';
import {IntervalAnalyticsService} from "./interval-analytics.service";
import {TrackServerReqService} from "../../../core/services/track-server-req.service";
import {EventFieldsService} from "../event-fields.service";
import {ActivatedRoute} from "@angular/router";
import {DashboardService} from "../../../core/services/dashboard.service";
import {NzNotificationService} from "ng-zorro-antd";
import {Tab} from "../../../core/services/explore.service";
import {FormArray, FormGroup} from "@angular/forms";
import {ChartState, Func, ViewStyle} from "../../../interface/base";
import {DashboardChart} from "../../../interface/dashboard";
import {LoadState} from "../../../interface/response";
import {Subscription} from "rxjs";
import { dateMoment } from 'src/app/shared/tt-chart/chart/utils';
import { DeviceService } from 'src/app/core/services/device.service';

@Component({
  selector: 'app-interval-analytics',
  templateUrl: './interval-analytics.component.html',
  styleUrls: ['./interval-analytics.component.less'],
  providers: [
    IntervalAnalyticsService
  ]
})
export class IntervalAnalyticsComponent implements OnInit {

  dashboardChart: DashboardChart;
  readonly LoadState = LoadState;
  private querySub: Subscription;
  hitCache :boolean = false
  timeStamp = ''
  @HostBinding('class.is_mobile') get isMobile () {
    return this.deviceService.isMobile;
  }
  chartResult = false
  constructor(
    private trackServerReqService: TrackServerReqService,
    private eventFieldsService: EventFieldsService,
    private intervalAnalyticService: IntervalAnalyticsService,
    private activatedRoute: ActivatedRoute,
    private dashboardService: DashboardService,
    private nzNotificationService: NzNotificationService,
    private deviceService:DeviceService
  ) {
    this.querySub = intervalAnalyticService.queryChange
      .subscribe(v => {
        this.queryFromUrl();
      })
    this.intervalAnalyticService.fromDashboard.subscribe(v => {
      this.dashboardChart = v;
      this.query()
    })
    if (intervalAnalyticService.queryKey) {
      this.queryFromUrl()
    }
  }

  ngOnInit(): void {

  }

  ngOnDestroy() {
    this.querySub.unsubscribe();
  }

  get curTab(): Tab {
    return this.intervalAnalyticService.chartData;
  }

  get state(): LoadState {
    return this.intervalAnalyticService.state;
  };

  get form() {
    return this.intervalAnalyticService.form;
  }

  get filterGroup() {
    return this.form.get('filters.filter') as FormGroup;
  }

  get tableId() {
    return this.trackServerReqService.currentApp.factTableId;
  }
  get hasCompare() {
    return this.intervalAnalyticService.hasCompare();
  }

  get isHorizontal() {
    return this.deviceService.isHorizontal;
  }

  query(notShare?: boolean) {
    this.chartResult = true
    this.intervalAnalyticService.setData({
      subscription: this.intervalAnalyticService.query(notShare)
        .subscribe(
          _ => {
            this.hitCache = _.cached_result
            this.timeStamp = (_.cached_result ? '缓存时间：' + dateMoment(_.result_timestamp).format('YYYY-MM-DD HH:mm:ss') + '，' : '') + '清除缓存，强制刷新'
          },
          err => err === 'invalid' && this.nzNotificationService.error('请选择分布属性/事件', '')
        )
    })
  }

  refresh() {
    this.intervalAnalyticService.refresh()
  }

  viewChange() {
    if (this.form.get('groupBy').value?.length) {
      this.query();
    }
  }

  chartStateChange(state: ChartState) {
    this.form.get('state').setValue(state);
  }

  cancelQuery() {
    this.intervalAnalyticService.cancelQuery();
  }

  pin(newChart?: boolean) {
    this.intervalAnalyticService.pin(newChart);
  }

  checkedChange(v?: any) {
    this.intervalAnalyticService.setData({formData: {...this.curTab.formData, EAP: this.form.getRawValue()}}, true)
  }

  private queryFromUrl() {
    this.intervalAnalyticService.getQueryDetail().subscribe(v => this.query(true))
  }

  readonly ViewStyle = ViewStyle;
  protected readonly Func = Func;

}
