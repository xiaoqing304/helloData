import {Component, HostBinding, OnDestroy, OnInit} from '@angular/core';
import {EventAnalyticsService} from "./event-analytics.service";
import {Subscription} from "rxjs";
import {FormArray, FormGroup} from "@angular/forms";
import {TrackServerReqService} from "../../../core/services/track-server-req.service";
import {ExploreService, Tab} from "../../../core/services/explore.service";
import {NzNotificationService} from "ng-zorro-antd";
import {fixFilterData, isBlank} from "../../../shared/utils/unit";
import {delay, mergeMap, tap} from "rxjs/operators";
import {ChartQuery, EventAnalysisField, EventAnalysisParam, EventAnalysisQueryFormData} from "../../../interface/query";
import {QueryBuilder, showResolution} from "../query-builder";
import {ChartState, Filter, FilterMode, ViewStyle} from "../../../interface/base";
import {FormModalService} from "../../../shared/form-modal/form-modal.service";
import {DashboardService} from "../../../core/services/dashboard.service";
import {ActivatedRoute} from "@angular/router";
import {DashboardChart} from "../../../interface/dashboard";
import {ChartResponseData, LoadState} from "../../../interface/response";
import {EventFieldsService} from "../event-fields.service";
import { dateMoment } from 'src/app/shared/tt-chart/chart/utils';
import { DeviceService } from 'src/app/core/services/device.service';

const views = [
  {
    "icon": "line-chart",
    "tooltipTitle": "线图",
    "type": "line"
  },
  {
    "icon": "bar-chart",
    "tooltipTitle": "柱状图",
    "type": "bar"
  },
  {
    "icon": "pie-chart",
    "tooltipTitle": "饼图",
    "type": "pie"
  },
  {
    "icon": "align-left",
    "tooltipTitle": "阶梯图",
    "type": "stair"
  },
  {
    "icon": "table",
    "tooltipTitle": "表格",
    "type": "table"
  },
  {
    "icon": "field-binary",
    "tooltipTitle": "数值",
    "type": "number"
  }
];

@Component({
  selector: 'app-event',
  templateUrl: './event.component.html',
  styleUrls: ['./event.component.less'],
  providers: [
    EventAnalyticsService
  ]
})
export class EventComponent implements OnInit, OnDestroy {

  chartViews = views;
  querySub: Subscription;
  filters: Filter[] = [];
  dashboardChart: DashboardChart;
  readonly LoadState = LoadState;
  readonly FilterMode = FilterMode;
  hitCache :boolean = false
  timeStamp = ''
  @HostBinding('class.is_mobile') get isMobile () {
    return this.deviceService.isMobile;
  }
  chartResult = false
  constructor(
    private trackServerReqService: TrackServerReqService,
    private eventFieldsService: EventFieldsService,
    private eventAnalyticsService: EventAnalyticsService,
    private activatedRoute: ActivatedRoute,
    private dashboardService: DashboardService,
    private nzNotificationService: NzNotificationService,
    private deviceService:DeviceService
  ) {
    this.querySub = eventAnalyticsService.queryChange
      .subscribe(v => {
        this.queryFromUrl();
      })
    this.eventAnalyticsService.fromDashboard.subscribe(v => {
      this.dashboardChart = v;
      this.query()
    })
    if (eventAnalyticsService.queryKey) {
      this.queryFromUrl()
    } else if (activatedRoute.snapshot.queryParams.events) {
      this.initEvents(activatedRoute.snapshot.queryParams.events);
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
  get isHorizontal() {
    return this.deviceService.isHorizontal;
  }

  get curTab(): Tab {
    return this.eventAnalyticsService.chartData;
  }

  get state(): LoadState {
    return this.eventAnalyticsService.state;
  };

  get form() {
    return this.eventAnalyticsService.form;
  }

  get filterGroup() {
    return this.form.get('filters.filter') as FormGroup;
  }

  get tableId() {
    return this.trackServerReqService.currentApp.factTableId;
  }

  get showResolution() {
    return showResolution(this.form.getRawValue())
  }

  query(notShare?: boolean) {
    this.chartResult = true
    this.eventAnalyticsService.setData({
      subscription: this.eventAnalyticsService.query(notShare)
        .subscribe(
          _ =>{

            this.hitCache = _.cached_result
            this.timeStamp = (_.cached_result ? '缓存时间：' + dateMoment(_.result_timestamp).format('YYYY-MM-DD HH:mm:ss') + '，' : '') + '清除缓存，强制刷新'
            return _},
          err => err === 'invalid' && this.nzNotificationService.error('请选择事件', '')
        )
    })
  }

  refresh() {
    this.eventAnalyticsService.refresh()
  }

  viewChange() {
    if (this.form.get('view').value === ViewStyle.table) {
      this.form.get('custom.showResolution').setValue(true)
    }
    if ((this.form.get('events') as FormArray).length) {
      this.query();
    }
  }

  chartStateChange(state: ChartState) {
    this.form.get('state').setValue(state);
  }

  cancelQuery() {
    this.eventAnalyticsService.cancelQuery();
  }

  pin(newChart?: boolean) {
    this.eventAnalyticsService.pin(newChart);
  }

  private initEvents(eventStr: string) {
    try {
      const events = JSON.parse(decodeURIComponent(eventStr));
      const sub = this.eventFieldsService.getEventFields().pipe(delay(1))
        .subscribe(ev => {
          const evValues: EventAnalysisField[] = ev.filter(i => events.includes(i.description))
            .map(field => ({type: 'event', field}));
          this.eventAnalyticsService.patchEventsForm(evValues, this.form.get('events') as FormArray);
          console.log(evValues);
          if (evValues?.length) {
            this.query();
            sub?.unsubscribe();
          }
        }, error => sub?.unsubscribe());
    } catch (e) {
      console.error(e);
    }
  }

  private queryFromUrl() {
    this.eventAnalyticsService.getQueryDetail().subscribe(v => this.query(true))
  }

}
