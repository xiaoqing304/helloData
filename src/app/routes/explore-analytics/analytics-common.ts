import {Injectable, OnDestroy} from "@angular/core";
import {QueryBuilder} from "./query-builder";
import {forkJoin, Observable, of, Subject, Subscription, throwError} from "rxjs";
import {FormBuilder, FormGroup} from "@angular/forms";
import {Location} from "@angular/common";
import {ActivatedRoute} from "@angular/router";
import {TrackServerReqService} from "../../core/services/track-server-req.service";
import {CommonService} from "../../core/services/common.service";
import {ExploreService, Tab} from "../../core/services/explore.service";
import {MetaService} from "../../core/services/meta.service";
import {
  delay,
  delayWhen,
  distinctUntilChanged,
  filter,
  map,
  mergeMap,
  shareReplay,
  startWith,
  tap
} from "rxjs/operators";
import {validateForm} from "../../shared/utils/form";
import {ChartQuery, EventAnalysisParam, EventAnalysisQueryFormData} from "../../interface/query";
import {Filter} from "../../interface/base";
import {EventFieldsService} from "./event-fields.service";
import {DashboardChart} from "../../interface/dashboard";
import {DashboardService} from "../../core/services/dashboard.service";
import {NzNotificationService} from "ng-zorro-antd";
import {FormModalService} from "../../shared/form-modal/form-modal.service";
import {ChartResponseData, LoadState} from "../../interface/response";
import {fixFilterData, isBlank} from "../../shared/utils/unit";
import {isRelativeTimeOverride} from "../../shared/time-override-picker/common";

@Injectable()
export class AnalyticsCommon implements OnDestroy {

  state: LoadState = LoadState.Initial;
  chartData: Tab = this.newTabData()
  form: FormGroup;
  chartId: string;
  dashboardId: string;
  dashboardChart: DashboardChart;
  readonly fromDashboard = new Subject<DashboardChart | null>();
  private sTimer;
  private firstSuccess = false;
  private queryUrl: string;
  private queryBuild: QueryBuilder;
  private querySubject = new Subject<string>();
  protected subs: Subscription[] = [];

  constructor(
    protected fb: FormBuilder,
    protected location: Location,
    protected activatedRoute: ActivatedRoute,
    protected tsr: TrackServerReqService,
    protected commonService: CommonService,
    protected exploreService: ExploreService,
    protected metaService: MetaService,
    protected eventFieldsService: EventFieldsService,
    protected dashboardService: DashboardService,
    protected nzNotificationService: NzNotificationService,
    protected formModalService: FormModalService,
  ) {
  }

  ngOnDestroy() {
    while (this.subs.length) {
      this.subs.shift().unsubscribe();
    }
  }

  get queryKey() {
    return this.queryUrl;
  }

  get basePath() {
    return '/' + this.activatedRoute.pathFromRoot.map(i => i.routeConfig?.path)
      .filter(i => i && !i.startsWith(':')).join('/') + '/'
  }

  get appId() {
    return this.tsr.currentApp.projectId;
  }

  get queryChange() {
    return this.querySubject.asObservable().pipe(distinctUntilChanged());
  }

  get timezone(){
    return this.tsr.timezone
  }

  private newTabData() {
    return {
      title: '',
      loading: true,
      is_success: 'READY',
      task_percent: 0,
      wait_message: '',
      chart: null,
      chartOriginData: null,
      subscription: null,
      queryParam: null,
      formData: null,
      formCache: null,
      shortUrl: status,
      showPercent: false,
      queryId: '',
      queryDuration: 0
    } as Tab;
  }

  setData(data: Partial<Tab>, isCover?: boolean) {
    if (isCover) {
      this.chartData = Object.assign(this.newTabData(), this.chartData, data)
    } else {
      Object.assign(this.chartData, data)
    }
  }

  protected init() {
    const {chart_id, dashboard_id} = this.activatedRoute.snapshot.queryParams;
    if (chart_id && dashboard_id) {
      this.chartId = chart_id;
      this.dashboardId = dashboard_id;
      this.getDashboardChart()
    }

    const paramsChange = this.activatedRoute.params.subscribe((param) => {
      if (!param.app) {
        this.location.go(this.basePath + this.appId)
        return;
      }
      this.tsr.changeCurrentApp(+param.app, true);
      if (param.query && this.queryUrl !== param.query) {
        this.queryUrl = param.query;
        this.querySubject.next(this.queryUrl);
      }
    });

    const appChange = this.tsr.appChange.pipe(filter((v, i) => i > 0), distinctUntilChanged())
      .pipe(tap(v => {
        console.log("APP CHANGE")
        this.location.go(this.basePath + this.appId);
        this.reset();
        this.qbSub = null;
      }))
      .pipe(mergeMap(v => this.updateFields()))
      .subscribe(v => {
      })

    const formLabelChange = this.form.get('labels').valueChanges
      .pipe(startWith([]))
      .pipe(distinctUntilChanged((a, b) => a?.length === b?.length && a.every(i => b.includes(i))))
      .pipe(mergeMap((v, index) => this.updateFields()))
      .subscribe()

    const viewChange = this.form.get('view').valueChanges
      .pipe(distinctUntilChanged())
      .pipe(filter((_, i) => i > 0))
      .subscribe(() => this.form.get('state').reset({}))

    this.subs.push(paramsChange, appChange, formLabelChange, viewChange);

  }

  private getDashboardChart() {
    this.dashboardService.getChartInfo(this.dashboardId, this.chartId)
      .pipe(delayWhen(v => this.commonService.getDimensionCache({table_id: String(this.tsr.currentApp.factTableId)})))
      .pipe(delay(100))
      .subscribe(v => {
        try {
          this.dashboardChart = v;
          const formData = JSON.parse(v.query_info);
          if (!formData.EAP) {
            this.nzNotificationService.error('链接有误', '')
            return;
          }
          if ((formData.EAP as EventAnalysisParam).filters?.filter?.child_filters) {
            const filter = (formData.EAP as EventAnalysisParam).filters.filter;
            filter.child_filters = filter.child_filters.map(i => fixFilterData(i)).filter(i => i);
          }
          this.reset(formData.EAP);
          this.fromDashboard.next(v)
        } catch (e) {
          console.error(e)
          this.nzNotificationService.error('链接有误', '')
        }
      })
  }

  pin(newChart?: boolean) {
    const {formData, queryParam, showPercent} = this.chartData;
    formData.EAP = this.form.getRawValue();
    if (!isRelativeTimeOverride(formData.EAP.time)) {
      this.formModalService.confirm({
        nzTitle: '确认保存到看板吗？',
        nzContent: '固定时间范围的查询，在看板中无法自动更新时间，确定保存到看板吗？',
        nzOnOk: () => {
          this.showPingModal(newChart, queryParam, showPercent, formData);
        }
      })
    } else {
      this.showPingModal(newChart, queryParam, showPercent, formData);
    }
  }

  private showPingModal(newChart: boolean, queryParam: any, showPercent: boolean, formData: any) {
    if (this.dashboardChart && !newChart) {
      this.formModalService.showDashboardChartModal('Edit', {
        ...queryParam,
        query_info: formData
      }, {showPercent: showPercent}, this.dashboardId, this.chartId).subscribe()
    } else {
      const {formData, queryParam, showPercent} = this.chartData;
      this.formModalService.showDashboardChartModal('New', {
        ...queryParam,
        query_info: formData
      }, {showPercent: showPercent}).subscribe()
    }
  }

  changeState(state: LoadState) {
    clearTimeout(this.sTimer);
    if (this.state === LoadState.Success && state === LoadState.Running) {
      this.chartData.loading = true;
      this.sTimer = setTimeout(() => this.state = state, 1000)
    } else if (!this.firstSuccess && state === LoadState.Success) {
      this.firstSuccess = true;
      this.chartData.loading = false;
      this.state = state;
    } else if (!this.firstSuccess && state === LoadState.Canceled) {
      this.state = LoadState.Initial;
    } else {
      this.chartData.loading = false;
      this.state = state;
    }
  }

  query(notShare?: boolean) {
    this.chartData.is_success = 'READY';
    return this.createQueryParams()
      .pipe(tap(v => {
        this.changeState(LoadState.Running);
        const formData = this.chartData.formCache = this.form.getRawValue() as EventAnalysisParam;
        this.chartData.formData = {
          ...v,
          EAP: this.chartData.formCache,
          projectId: this.tsr.appId,
          view: QueryBuilder.toViewStyle(formData.view)
        } as EventAnalysisQueryFormData;
        this.chartData.task_percent = 0;
        this.chartData.queryParam = v;
        if (notShare) {
          this.chartData.shortUrl = this.queryKey;
          return
        }
        this.exploreService.share({detail: JSON.stringify(this.chartData.formData)}).subscribe(v => {
          this.chartData.shortUrl = v['short_url'];
          this.setQueryUrl(this.chartData.shortUrl);
        })
      }))
      .pipe(mergeMap(v => this.exploreService.exploreChart(v)))
      .pipe(tap(v => this.updateData(v), err => {
        if (err !== 'invalid') {
          this.changeState(LoadState.Failed);
        }
        console.error(err);
      }))
  }

  sortByFn(order, list) {
    list.sort((a, b) => order.indexOf(a.name) - order.indexOf(b.name));
    return list
  }

  updateData(v: ChartResponseData) {
    if (isBlank(v)) {
      return;
    }
    this.chartData.queryId = v.query_id;
    this.chartData.task_percent = v['progress'] > this.chartData.task_percent || this.chartData.task_percent === 100
      ? v['progress'] : this.chartData.task_percent;
    this.chartData.wait_message = v['msg'];
    switch (v['status']) {
      case 'success':
        this.changeState(LoadState.Success);
        this.chartData = {...this.chartData, chartOriginData: v};
        this.chartData.is_success = 'SUCCESS';
        if (!v.dataSource?.data?.length) {
          this.changeState(LoadState.Failed);
          this.chartData.is_success = 'FAILED';
        }
        break;
      case 'error':
        this.changeState(LoadState.Failed);
        this.chartData.is_success = 'FAILED';
        break;
      case 'processing':
        break;
    }
  }

  refresh() {
    this.changeState(LoadState.Running);
    const params = this.chartData.queryParam as ChartQuery;
    params.drill_state.cache = false;
    this.exploreService.exploreChart(params)
      .subscribe(v => {
        this.updateData(v);
      }, err => {
        this.changeState(LoadState.Failed);
        console.error(err);
      })
  }

  cancelQuery() {
    this.changeState(LoadState.Canceled);
    this.chartData.loading = false;
    this.chartData.is_success = 'CANCEL';
    this.exploreService.delayCancelQuery(this.chartData.queryId).subscribe();
    this.chartData.subscription?.unsubscribe();
  }

  reset(v?: any) {
  };

  getEvents(): string[] {
    return [];
  }

  getLabels(): string[] {
    return this.form.get('labels').value || [];
  }

  updateFields() {
    console.log('Update')
    return this.eventFieldsService.updateFields(this.getLabels(), this.getEvents())
  }

  createQueryParams() {
    return validateForm(this.form).pipe(mergeMap(valid => {
      if (!valid) {
        return throwError('invalid')
      }
      const formValue = this.form.getRawValue();
      return this.createQueryBuilder().pipe(mergeMap(_ => {
        return this.queryBuild.createParams(formValue,false,this.timezone).pipe(tap(param => {
          this.queryBuild.setShareDetail(param, formValue, this.appId)
        }))
      }))

    }))
  }

  getQueryDetail() {
    return this.exploreService.shareDetail({short_url: this.queryUrl})
      .pipe(map(({detail}) => JSON.parse(detail) as EventAnalysisQueryFormData))
      .pipe(tap(formData => this.reset(formData.EAP)))
  }

  setQueryUrl(url: string) {
    this.queryUrl = url;
    this.location.go(this.basePath + this.appId + '/' + url)
  }

  private qbSub: Observable<any>;

  private createQueryBuilder() {
    if (!this.qbSub) {
      this.qbSub = forkJoin([
        this.metaService.getTableInfo(this.tsr.currentApp.factTableId),
        this.commonService.getDimensionCache({table_id: '' + this.tsr.currentApp.factTableId}),
      ]).pipe(tap(([t, f]) => {
        this.queryBuild = new QueryBuilder(this.commonService, t, f);
      }), shareReplay(1))
    }
    return this.qbSub
  }
}
