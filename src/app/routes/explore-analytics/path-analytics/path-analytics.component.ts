import { Component, HostBinding, OnInit} from '@angular/core';
import {PathAnalyticsService} from "./path-analytics.service";
import {ChartState, Filter, FilterMode, ViewStyle} from "../../../interface/base";
import {LoadState} from "../../../interface/response";
import {fixFilterData} from "../../../shared/utils/unit";
import {FormArray, FormGroup} from "@angular/forms";
import {Subscription} from "rxjs";
import {DashboardChart} from "../../../interface/dashboard";
import {TrackServerReqService} from "../../../core/services/track-server-req.service";
import {NzNotificationService} from "ng-zorro-antd";
import { EventFieldsService } from '../event-fields.service';
import { dateMoment } from 'src/app/shared/tt-chart/chart/utils';
import { DeviceService } from 'src/app/core/services/device.service';

@Component({
  selector: 'app-path-analytics',
  templateUrl: './path-analytics.component.html',
  styleUrls: ['./path-analytics.component.less'],
  providers: [
    PathAnalyticsService
  ]
})
export class PathAnalyticsComponent implements OnInit {

  dashboardChart: DashboardChart;
  querySub: Subscription;
  filters: Filter[] = [];
  hitCache :boolean = false
  timeStamp = ''
  @HostBinding('class.is_mobile') get isMobile () {
    return this.deviceService.isMobile;
  }
  constructor(
    private nzNotificationService: NzNotificationService,
    private trackServerReqService: TrackServerReqService,
    private pathAnalyticsService: PathAnalyticsService,
    private eventFieldsService:EventFieldsService,
    private deviceService:DeviceService
  ) {
    this.pathAnalyticsService.updateFields();
    this.querySub = pathAnalyticsService.queryChange
    .subscribe(v => {
      this.queryFromUrl();
    })
    this.pathAnalyticsService.fromDashboard.subscribe(v => {
      this.dashboardChart = v;
      this.query()
    })
    if (pathAnalyticsService.queryKey) {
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

  hasFilter(filter: FormGroup) {
    return fixFilterData(filter?.getRawValue())?.child_filters?.length > 0;
  }

  get curTab() {
    return this.pathAnalyticsService.chartData
  }

  get state() {
    return this.pathAnalyticsService.state;
  }

  get form() {
    return this.pathAnalyticsService.form;
  }

  get events() {
    return this.form.get('events') as FormArray;
  }
  get crowds() {
    return this.form.get('crowds') as FormArray;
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
    return this.pathAnalyticsService.queryKey
  }

  private sTimer;
  private firstSuccess = false;
  formatter = (value: number) => value > 0 ? `第 ${value}` : '';
  parser = (value: string) => value.replace('第 ', '');


  query(notShare?: boolean) {
    this.pathAnalyticsService.setData({
      subscription: this.pathAnalyticsService.query(notShare)
        .subscribe(v => {
          this.hitCache = v.cached_result
          this.timeStamp = (v.cached_result ? '缓存时间：' + dateMoment(v.result_timestamp).format('YYYY-MM-DD HH:mm:ss') + '，' : '') + '清除缓存，强制刷新'
        }, err => {
          if (err === 'invalid') {
            this.nzNotificationService.error('请选择事件', '')
          }
          console.error(err);
        })
    })
  }


  refresh() {
    this.pathAnalyticsService.refresh()
  }

  chartStateChange(state) {
    this.form.get('state').setValue(state)
    this.checkedChange(state);
    // this.pathAnalyticsService.updateTrendData();
  }

  cancelQuery() {
    this.pathAnalyticsService.cancelQuery()
  }

  checkedChange(state: ChartState) {
    this.pathAnalyticsService.setData({formData: {...this.curTab.formData, EAP: this.form.getRawValue()}})
  }

  pin(newChart?: boolean) {
    this.pathAnalyticsService.pin(newChart)
  }

  readonly ViewStyle = ViewStyle;
  readonly LoadState = LoadState;
  readonly FilterMode = FilterMode;

  private queryFromUrl() {
    this.pathAnalyticsService.getQueryDetail().subscribe(v => this.query(true))
  }

  getItemFilterForm(item) {
    return item.get('filter') as FormGroup | null
  }
}
