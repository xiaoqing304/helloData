import { Component, HostBinding, OnInit } from '@angular/core';
import {DistributionAnalyticsService} from "./distribution-analytics.service";
import {TrackServerReqService} from "../../../core/services/track-server-req.service";
import {EventFieldsService} from "../event-fields.service";
import {EventAnalyticsService} from "../event/event-analytics.service";
import {ActivatedRoute} from "@angular/router";
import {DashboardService} from "../../../core/services/dashboard.service";
import {NzNotificationService} from "ng-zorro-antd";
import {fixFilterData} from "../../../shared/utils/unit";
import {Tab} from "../../../core/services/explore.service";
import {FormArray, FormGroup} from "@angular/forms";
import {ChartState, Func, ViewStyle} from "../../../interface/base";
import {DashboardChart} from "../../../interface/dashboard";
import {LoadState} from "../../../interface/response";
import {Subscription} from "rxjs";
import { dateMoment } from 'src/app/shared/tt-chart/chart/utils';
import { DeviceService } from 'src/app/core/services/device.service';


@Component({
  selector: 'app-distribution-analytics',
  templateUrl: './distribution-analytics.component.html',
  styleUrls: ['./distribution-analytics.component.less'],
  providers: [
    DistributionAnalyticsService
  ]
})
export class DistributionAnalyticsComponent implements OnInit {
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
    private distributionAnalyticsService: DistributionAnalyticsService,
    private activatedRoute: ActivatedRoute,
    private dashboardService: DashboardService,
    private nzNotificationService: NzNotificationService,
    private deviceService:DeviceService
  ) {
    this.querySub = distributionAnalyticsService.queryChange
      .subscribe(v => {
        this.queryFromUrl();
      })
    this.distributionAnalyticsService.fromDashboard.subscribe(v => {
      this.dashboardChart = v;
      this.query()
    })
    if (distributionAnalyticsService.queryKey) {
      this.queryFromUrl()
    }
  }

  ngOnInit(): void {

  }

  ngOnDestroy() {
    this.querySub.unsubscribe();
  }

  get curTab(): Tab {
    return this.distributionAnalyticsService.chartData;
  }

  get state(): LoadState {
    return this.distributionAnalyticsService.state;
  };

  get form() {
    return this.distributionAnalyticsService.form;
  }

  get filterGroup() {
    return this.form.get('filters.filter') as FormGroup;
  }

  get tableId() {
    return this.trackServerReqService.currentApp.factTableId;
  }
  get hasCompare() {
    return this.distributionAnalyticsService.hasCompare();
  }

  get isHorizontal() {
    return this.deviceService.isHorizontal;
  }

  stepSectionChange(ev) {
    console.log(ev, this.form.get('stepSection').value)
  }
  query(notShare?: boolean) {
    this.chartResult = true
    this.distributionAnalyticsService.setData({
      subscription: this.distributionAnalyticsService.query(notShare)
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
    this.distributionAnalyticsService.refresh()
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
    this.distributionAnalyticsService.cancelQuery();
  }

  pin(newChart?: boolean) {
    this.distributionAnalyticsService.pin(newChart);
  }

  checkedChange(v?: any) {
    this.distributionAnalyticsService.setData({formData: {...this.curTab.formData, EAP: this.form.getRawValue()}}, true)
  }

  private queryFromUrl() {
    this.distributionAnalyticsService.getQueryDetail().subscribe(v => this.query(true))
  }

  readonly ViewStyle = ViewStyle;
  protected readonly Func = Func;
}
