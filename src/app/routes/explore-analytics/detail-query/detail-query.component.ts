import { Component, HostBinding, OnInit } from '@angular/core';
import {DetailQueryService} from "./detail-query.service";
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
  selector: 'app-detail-query',
  templateUrl: './detail-query.component.html',
  styleUrls: ['./detail-query.component.less'],
  providers: [
    DetailQueryService
  ]
})
export class DetailQueryComponent implements OnInit {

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
    private detailQueryService: DetailQueryService,
    private activatedRoute: ActivatedRoute,
    private dashboardService: DashboardService,
    private nzNotificationService: NzNotificationService,
    private deviceService:DeviceService
  ) {
    this.querySub = detailQueryService.queryChange
      .subscribe(v => {
        this.queryFromUrl();
      })
    this.detailQueryService.fromDashboard.subscribe(v => {
      this.dashboardChart = v;
      this.query()
    })
    if (detailQueryService.queryKey) {
      this.queryFromUrl()
    }
  }

  ngOnInit(): void {

  }

  ngOnDestroy() {
    this.querySub.unsubscribe();
  }

  get curTab(): Tab {
    return this.detailQueryService.chartData;
  }

  get state(): LoadState {
    return this.detailQueryService.state;
  };

  get form() {
    return this.detailQueryService.form;
  }

  get filterGroup() {
    return this.form.get('filters.filter') as FormGroup;
  }

  get tableId() {
    return this.trackServerReqService.currentApp.factTableId;
  }
  get hasCompare() {
    return this.detailQueryService.hasCompare();
  }
  get isHorizontal() {
    return this.deviceService.isHorizontal;
  }

  stepSectionChange(ev) {
    console.log(ev, this.form.get('stepSection').value)
  }
  query(notShare?: boolean) {
    this.chartResult = true
    this.detailQueryService.setData({
      subscription: this.detailQueryService.query(notShare)
        .subscribe(
          _ => {
            this.hitCache = _.cached_result
            this.timeStamp = (_.cached_result ? '缓存时间：' + dateMoment(_.result_timestamp).format('YYYY-MM-DD HH:mm:ss') + '，' : '') + '清除缓存，强制刷新'
          },
          err => err === 'invalid' && this.nzNotificationService.error('请选择显示字段', '')
        )
    })
  }

  refresh() {
    this.detailQueryService.refresh()
  }

  viewChange() {
    if (this.form.get('samples').value.length) {
      this.query();
    }
  }

  chartStateChange(state: ChartState) {
    this.form.get('state').setValue(state);
  }

  cancelQuery() {
    this.detailQueryService.cancelQuery();
  }

  pin(newChart?: boolean) {
    this.detailQueryService.pin(newChart);
  }

  checkedChange(v?: any) {
    this.detailQueryService.setData({formData: {...this.curTab.formData, EAP: this.form.getRawValue()}}, true)
  }

  private queryFromUrl() {
    this.detailQueryService.getQueryDetail().subscribe(v => this.query(true))
  }

  readonly ViewStyle = ViewStyle;
  protected readonly Func = Func;
}
