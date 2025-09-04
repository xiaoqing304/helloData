import { Component, HostBinding, OnInit } from '@angular/core';
import {FormArray, FormGroup} from "@angular/forms";
import {TrackServerReqService} from "../../../core/services/track-server-req.service";
import {ChartState, ViewStyle} from "../../../interface/base";
import {FunnelAnalyticsService} from "./funnel-analytics.service";
import {Tab} from "../../../core/services/explore.service";
import {Subscription} from "rxjs";
import {DashboardChart} from "../../../interface/dashboard";
import {EventFieldsService} from "../event-fields.service";
import {ActivatedRoute} from "@angular/router";
import {DashboardService} from "../../../core/services/dashboard.service";
import {NzNotificationService} from "ng-zorro-antd";
import {LoadState} from "../../../interface/response";
import { dateMoment } from 'src/app/shared/tt-chart/chart/utils';
import { DeviceService } from 'src/app/core/services/device.service';

@Component({
  selector: 'app-funnel-analytics',
  templateUrl: './funnel-analytics.component.html',
  styleUrls: ['./funnel-analytics.component.less'],
  providers: [
    FunnelAnalyticsService
  ]
})
export class FunnelAnalyticsComponent implements OnInit {


  querySub: Subscription;
  dashboardChart: DashboardChart;
  LoadState = LoadState;
  readonly ViewStyle = ViewStyle;
  hitCache :boolean = false
  timeStamp = ''
  @HostBinding('class.is_mobile') get isMobile () {
    return this.deviceService.isMobile;
  }
  chartResult = false
  constructor(
    private trackServerReqService: TrackServerReqService,
    private eventFieldsService: EventFieldsService,
    private funnelAnalyticsService: FunnelAnalyticsService,
    private activatedRoute: ActivatedRoute,
    private dashboardService: DashboardService,
    private nzNotificationService: NzNotificationService,
    private deviceService:DeviceService
  ) {
    this.querySub = funnelAnalyticsService.queryChange
      .subscribe(v => {
        this.queryFromUrl();
      })
    this.funnelAnalyticsService.fromDashboard.subscribe(v => {
      this.dashboardChart = v;
      this.query()
    })
    if (funnelAnalyticsService.queryKey) {
      this.queryFromUrl()
    }
  }

  get curTab(): Tab {
    return this.funnelAnalyticsService.chartData;
  }

  get state(): LoadState {
    return this.funnelAnalyticsService.state;
  };

  get isHorizontal() {
    return this.deviceService.isHorizontal;
  }

  ngOnInit(): void {
  }

  ngOnDestroy() {
    this.querySub.unsubscribe();
  }

  get form() {
    return this.funnelAnalyticsService.form;
  }

  get filterGroup() {
    return this.form.get('filters.filter') as FormGroup;
  }

  get tableId() {
    return this.trackServerReqService.currentApp.factTableId;
  }

  query(notShare?: boolean) {
    this.chartResult = true
    this.funnelAnalyticsService.setData({
      subscription: this.funnelAnalyticsService.query(notShare)
        .subscribe(
          _ => {
            this.hitCache = _.cached_result
            this.timeStamp = (_.cached_result ? '缓存时间：' + dateMoment(_.result_timestamp).format('YYYY-MM-DD HH:mm:ss') + '，' : '') + '清除缓存，强制刷新'
            return _},
            err => err === 'invalid' && this.nzNotificationService.error('请选择漏斗步骤', '')
        )
    })
  }

  refresh() {
    this.funnelAnalyticsService.refresh();
  }

  viewChange() {
    if ((this.form.get('steps') as FormArray).length) {
      this.query();
    }
  }

  chartStateChange(state: ChartState) {
    console.log(state);
    this.form.get('state').setValue(state);
  }

  cancelQuery() {
    this.funnelAnalyticsService.cancelQuery();
  }

  checkedChange(state: ChartState) {
    this.funnelAnalyticsService.setData({formData: {...this.curTab.formData, EAP: this.form.getRawValue()}}, true)
  }

  pin(newChart?: boolean) {
    this.funnelAnalyticsService.pin(newChart)
  }
  private queryFromUrl() {
    this.funnelAnalyticsService.getQueryDetail().subscribe(v => this.query(true))
  }

}
