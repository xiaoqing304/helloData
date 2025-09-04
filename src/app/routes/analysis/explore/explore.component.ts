import {AfterViewInit, ChangeDetectorRef, Component, OnDestroy, OnInit, ViewChild} from '@angular/core';
import {FormBuilder, FormGroup} from '@angular/forms';
import {NzMessageService} from 'ng-zorro-antd';
import {NzNotificationService} from 'ng-zorro-antd/notification';
import {getMeasureFunc, getUrlPrefix} from 'src/app/shared/utils/dictionary';
import {ExploreService, Tab, TabStatus} from 'src/app/core/services/explore.service';
import {CohortService} from 'src/app/core/services/cohort.service';
import {CommonService} from 'src/app/core/services/common.service';
import {DashboardService} from 'src/app/core/services/dashboard.service';
import {forkJoin, Observable, Subject, Subscription, throwError} from 'rxjs';
import {delay, delayWhen, map, mergeMap, skip} from 'rxjs/operators';
import {getUuid} from 'src/app/shared/utils/generator';
import {ActivatedRoute, Router} from '@angular/router';
import {ClipboardService} from 'ngx-clipboard';
import {ExploreFilterComponent} from './explore-filter/explore-filter.component';
import {getValid, isBlank, isRelativeTime, timestamp2Date} from 'src/app/shared/utils/unit';
import {
  checkAllForm,
  tableFieldCompareWith,
  timeStampToFormInfo,
  trimFromData,
  validateForm
} from 'src/app/shared/utils/form';
import {deepCopy} from '@delon/util';
import {MetricService} from "../../../core/services/metric.service";
import {FunnelService} from "../../../core/services/funnel.service";
import {pathChartHeight} from "../../../core/services/options";
import {TtI18nBase} from "../../../shared/i18n/tt-i18n.base";
import {I18nService} from "../../../core/services/i18n.service";
import isEqual from 'lodash/isEqual'
import {Func, TableField, ViewStyle} from "../../../interface/base";
import {ExploreChartComponent} from "../../../shared/explore-chart/explore-chart.component";
import {SysNotificationService} from "../../../core/services/sys-notification.service";
import {d1, d2, getDurationStr} from "../../../shared/utils/date";
import {FormModalService} from "../../../shared/form-modal/form-modal.service";
import {TimeOverride} from "../../../interface/cohort";
import {dateMoment} from "../../../shared/tt-chart/chart/utils";
import {ChartQuery, TableFieldParam} from "../../../interface/query";
import {ExploreFormService} from "./explore-form.service";
import {SettingsService} from "../../../core/services/settings.service";
import {getTimeColFromQuery} from "../../../shared/utils/preprocess";

export type HandleOkType = 'pin' | 'share';
export type UrlFrom = 'cohort' | 'meta' | 'share' | 'dashboard' | 'metric' | 'funnel';

@Component({
  selector: 'app-explore',
  templateUrl: './explore.component.html',
  styleUrls: ['./explore.component.less'],
  providers: [
    ExploreFormService
  ]
})
/** 有以下几个地方有互斥 */
/**
 * 1. time compare，只能有一个measure，多个groupby，filter basic
 * 2. 多个measure，不能选groupby，只能选filter basic
 * 3. filter compare，只能有一个measure，不能选groupby，不能选time compare
 */
export class ExploreComponent extends TtI18nBase implements OnInit, AfterViewInit, OnDestroy {
  @ViewChild(ExploreChartComponent, {static: false}) chartComponent: ExploreChartComponent;
  @ViewChild(ExploreFilterComponent) formComponent: ExploreFilterComponent;
  private destroy$ = new Subject();
  loadingId: string
  /** form初始值 */
  pinForm: FormGroup = null;
  isPinModalVisible = false;
  isShareModalVisible = false;
  shareUrl = null;
  handleOkType: HandleOkType;
  urlFrom: UrlFrom = null;

  userName: string;
  tabList: Tab[] = [];
  _currentSelectedTabIndex = 0;

  pathHeight = 400
  routerParams = this.activatedRoute.snapshot.queryParams;
  showForm = true;
  pageShowCallback: (() => void)[] = [];
  expandForm: boolean;
  expandSub: Subscription;

  set currentSelectedTabIndex(i: number) {
    if (i !== this._currentSelectedTabIndex) {
      const tab = this.getTabByIndex(this._currentSelectedTabIndex);
      if (tab) {
        tab.formCache = this.form.getRawValue();
      }
      this._currentSelectedTabIndex = i
      this.tabChange(i)
    }
  }

  get currentSelectedTabIndex() {
    return this._currentSelectedTabIndex
  }

  get curTab() {
    return this.tabList[this.currentSelectedTabIndex];
  };

  get form(): FormGroup {
    return this.formComponent?.form
  }

  get bgImg() {
    return this.commonService.userImgBase64
  }

  get exploreLocation() {
    if (this.form?.get('view')?.value === ViewStyle.box) {
      return 'box'
    }
    const pathArr = location.pathname.split('/');
    return pathArr[pathArr.length - 1];
  }

  get allowSave() {
    return this.exploreService.formDashboard?.id && this.curTab.is_success === 'SUCCESS';
  }

  get hasLoadingTab() {
    return this.tabList?.some(i => i.loading);
  }

  constructor(
    private msg: NzMessageService,
    private cdr: ChangeDetectorRef,
    private exploreService: ExploreService,
    private settingsService: SettingsService,
    private exploreFormService: ExploreFormService,
    private formModalService: FormModalService,
    private metricService: MetricService,
    private funnelService: FunnelService,
    private cohortService: CohortService,
    private commonService: CommonService,
    private dashboardService: DashboardService,
    private clipboardService: ClipboardService,
    private activatedRoute: ActivatedRoute,
    private notification: NzNotificationService,
    private fb: FormBuilder,
    private router: Router,
    private sysNotificationService: SysNotificationService,
    protected i18nService: I18nService
  ) {
    super(i18nService);
    this.expandSub = this.exploreService.expandFilter$.subscribe(v => {
      this.expandForm = v;
    });
  }

  ngOnInit(): void {
    this.pageTabsInit();
    this.activatedRoute.url
      .pipe(skip(1))
      .subscribe(v => {
        this.exploreService.reload();
      });
    this.commonService.getUserInfoCache().subscribe(x => {
      this.userName = x.username;
    });
    document.addEventListener('visibilitychange', this.pageVisibleHandler)
    this.initNavigatorParams();
  }

  ngAfterViewInit(): void {
  }

  ngOnDestroy(): void {
    this.tabList.forEach(i => i.subscription?.unsubscribe());
    this.destroy$.next();
    this.destroy$.complete();
    this.expandSub.unsubscribe();
    document.removeEventListener('visibilitychange', this.pageVisibleHandler)
  }

  toggleExpandForm() {
    this.exploreService.expandFormSlider(!this.expandForm);
  }

  pageVisibleHandler = () => {
    while (this.pageShowCallback.length) {
      this.pageShowCallback.shift()();
    }
  }

  pageTabsInit() {
    const tabList = this.tabList = this.exploreService.getTabsFromStorage();
    const exploreId = this.routerParams.explore_id || this.routerParams.id;
    if (exploreId) {
      const idx = tabList.findIndex(tab => tab.shortUrl === exploreId)
      if (idx < 0) {
        const tab = this.createNewTab(false, 'READY', 0, null, '')
        tab.shortUrl = exploreId;
        tabList.push(tab)
        this._currentSelectedTabIndex = tabList.length - 1
      } else {
        this._currentSelectedTabIndex = idx;
      }
    } else {
      tabList.push(this.createNewTab(false, 'READY', 0, null, ''))
      this._currentSelectedTabIndex = tabList.length - 1
    }
  }

  /**
   * 其他页面跳转到当前页面，执行当前函数
   * 参数命名原则，{实体}_{属性}，如table_id。有多个实体的时候，方便区分。
   * 格式: url?type={}&table_name={}&table_id={}&metric_id=}{}
   */
  initNavigatorParams() {
    switch (this.routerParams['type']) {
      case 'explore':
        this.urlFrom = 'share';
        this.initShare();
        break;
      case 'cohort':
        this.urlFrom = 'cohort';
        this.initCohort();
        break;
      case 'meta':
        this.urlFrom = 'meta';
        this.initMeta();
        break;
      case 'metric':
        this.urlFrom = 'metric';
        this.initMetric();
        break;
      case 'dashboard':
        this.urlFrom = 'dashboard';
        this.initDashboard(this.routerParams['chart_id'], this.routerParams['dashboard_id']);
        break;
      case 'funnel':
        this.urlFrom = 'funnel';
        this.initFunnel(true);
        break;
      case 'funnel_view':
        this.urlFrom = 'funnel';
        this.initFunnel(false);
        break;
      default:
        if (this.routerParams.id || this.routerParams.explore_id) {
          this.initShare();
        }
    }
  }

  initFunnel(isFunnelStep: boolean) {
    if (!this.routerParams['id']) {
      this.notification.error(this.i18nText('explore.message.shareLinkError') || '链接有误。', '')
      return
    }

    this.exploreFormService.unlock();
    this.showGlobalLoading();
    this.funnelService.getFunnelDetail({funnel_id: this.routerParams['id']})
      .pipe(mergeMap(funnel => this.commonService.getDimensionCache({table_id: funnel['table'].id}).pipe(map(dimension => ({
        funnel,
        dimension
      })))))
      .subscribe(({funnel, dimension}) => {
        const dim = dimension.find(i => i.field_type === 'user_max_terminal_state' && i.id === +this.routerParams['id'])
        if (!dim) {
          this.notification.error(this.i18nText('explore.message.FunnelError') || 'Funnel Metric不存在', '')
          return
        }
        const patchValues: any = {
          drill_state: {
            filter_group: [],
            funnel_param: {}
          },
        }
        if (isFunnelStep) {
          patchValues.drill_state = {
            start: timeStampToFormInfo(this.routerParams['start']),
            end: timeStampToFormInfo(this.routerParams['end']),
            filter_group: [{
              "name": "A",
              "filter": {
                "type": "logical",
                "operator": "and",
                "child_filters": [{
                  "type": "compare",
                  "dim": {...dim, type: dim.field_type, identifier: dim.id},
                  "operator": "eq",
                  "values": [this.routerParams['step']]
                }]
              }
            }]
          }
        } else {
          patchValues.drill_state.funnel_param = {
            funnel_id: +this.routerParams.id,
            detail: funnel
          }
        }
        this.exploreFormService.patchFormValues(patchValues);
        this.preSubmit(this.currentSelectedTabIndex, 'funnel')
        this.exploreFormService.unlock();
      })

  }

  initMetric() {
    if (!this.routerParams['id']) {
      this.notification.error(this.i18nText('explore.message.shareLinkError') || '链接有误。', '')
      return
    }
    this.exploreFormService.lock();
    this.showGlobalLoading();
    (
      +this.routerParams.compound ?
        this.metricService.getCompositeMetric(this.routerParams['id']) :
        this.metricService.getMetricDetail({metric_id: this.routerParams['id']})
    ).pipe(mergeMap(metric => {
      const tableId = +this.routerParams.compound ? metric['table_id'] : metric['table'].id
      return this.commonService.getDimensionCache({table_id: tableId}).pipe(map(dimension => ({dimension, metric})))
    })).subscribe(({metric, dimension}) => {
      const metricDim = dimension.find(i => i.id === metric['id'] && i.field_type === metric['metric_type'])
      const patchValues: { [k: string]: any } = {}
      if (metric['metric_type'] === 'per_actor_metric') {
        patchValues.view = 'distribution'
        patchValues.drill_state = {
          group_by: metricDim ? [{...metricDim, type: metricDim.field_type, identifier: metricDim.id}] : []
        }
        const {start, end, time_window} = metric['time_override'] || {}
        if (time_window && time_window.desc) {
          patchValues.drill_state.time_window = JSON.parse(time_window.desc)
        }
        if (start && end) {
          patchValues.drill_state.start = {
            desc: timestamp2Date(start, 'yyyy-MM-dd HH:mm:ss'),
            time: start
          }
          patchValues.drill_state.end = {
            desc: timestamp2Date(end, 'yyyy-MM-dd HH:mm:ss'),
            time: end
          }
        }
      } else {
        patchValues.view = 'time_line'
        patchValues.drill_state = {
          aggregators: [{
            func: metricDim,
            dim: null,
            aggregator_title: null
          }]
        }
      }
      // @ts-ignore
      this.exploreFormService.patchFormValues(patchValues as ChartQuery)
      this.preSubmit(this.currentSelectedTabIndex, 'metric')
      this.exploreFormService.unlock();
    })
  }

  /** 最好还是通过拿id的形式通过接口去拿参数 */
  initDashboard(chartId, dashboardId) {
    if (!chartId || !dashboardId) {
      this.notification.error(this.i18nText('explore.message.shareLinkError') || '分享链接有误。', '')
      return
    }
    this.exploreFormService.lock();
    this.showGlobalLoading()
    this.dashboardService.getChartInfo(dashboardId, chartId)
      .pipe(mergeMap(dashboardChart => {
        const dashboardDetail = JSON.parse(dashboardChart['query_info']);
        return forkJoin([
          this.commonService.getDatasetCache().pipe(map(list => list.find(i => i.id === +dashboardDetail.table))),
          this.commonService.getDimensionCache({table_id: dashboardDetail.table})
        ]).pipe(map(([tableInfo, dimension]) => {
          dashboardDetail.drill_state.table_info = tableInfo;
          return {dashboardChart, dashboardDetail, dimension}
        }))
      }))
      .subscribe(({dashboardChart: v, dashboardDetail, dimension}) => {
        try {
          if (dashboardDetail['drill_state']['time_compare'] &&
            !dashboardDetail['drill_state']['time_compare'].time &&
            !dashboardDetail['drill_state']['time_compare'].desc) {
            dashboardDetail['drill_state']['time_compare'] = null
            dashboardDetail['drill_state']['show_time_compare'] = false
          }
          if (typeof dashboardDetail['drill_state']['time_window'] === 'string') {
            dashboardDetail['drill_state']['time_window'] = [dashboardDetail['drill_state']['time_window']];
          }
          if (typeof dashboardDetail['drill_state']['granularity'] === 'string') {
            dashboardDetail['drill_state']['granularity'] = [dashboardDetail['drill_state']['granularity']];
          }
          const timeCol = getTimeColFromQuery(dashboardDetail);
          const groupByParams = parseGroupByParam(this.routerParams.group_by, timeCol);
          if (groupByParams?.length) {
            dashboardDetail['drill_state']['group_by'] = groupByParams.map(i =>
              dimension.find(ii => tableFieldCompareWith(i, ii))).filter(i => i);
          }
          this.moveFilterToBasicGroup(dashboardDetail);
          if (!isBlank(dashboardDetail['drill_state']['time_compare'])) {
            this.formComponent.timeCompare = [
              ...this.formComponent.timeCompare,
              dashboardDetail['drill_state']['time_compare']
            ];
          }
          this.exploreService.formDashboard = {id: dashboardId, chart: chartId, title: v.title};
          this.exploreFormService.patchFormValues(dashboardDetail);
          this.preSubmit(this.currentSelectedTabIndex, 'dashboard');
          this.exploreFormService.unlock();
        } catch (e) {
          console.error(e)
          this.notification.error(this.i18nText('explore.message.shareLinkError') || '分享链接有误。', '')
          this.hideGlobalLoading()
          this.exploreFormService.unlock();
        }
      }, err => {
        this.notification.error(this.i18nText('explore.message.shareLinkError') || '分享链接有误。', '')
        this.hideGlobalLoading()
        this.exploreFormService.unlock();
        return
      });
  }

  initShare(tab?: Tab) {
    this.showGlobalLoading();
    const queryParam = this.activatedRoute.snapshot.queryParams;
    const exploreId = tab?.shortUrl || queryParam.explore_id || queryParam.id;
    if (!exploreId) {
      this.notification.error(this.i18nText('explore.message.shareLinkError') || '分享链接有误。', '')
      this.hideGlobalLoading()
      return
    }
    this.exploreFormService.lock();
    this.exploreService.shareDetail({short_url: exploreId})
      .pipe(mergeMap(({detail}) => {
        if (!detail) {
          return throwError('')
        }
        const shareDetail = JSON.parse(detail);
        return forkJoin([
          this.commonService.getDatasetCache().pipe(map(list => list.find(i => i.id === +shareDetail.table))),
          this.commonService.getDimensionCache({table_id: shareDetail.table})
        ]).pipe(map(([tableInfo, dimension]) => {
          shareDetail.drill_state.table_info = tableInfo;
          return {shareDetail, dimension}
        }))
      }))
      .pipe(delay(1))
      .subscribe(({shareDetail, dimension}) => {
          this.moveFilterToBasicGroup(shareDetail)
          this.fixDistributionData(shareDetail)
          this.fixRetentionData(shareDetail)
          this.fixFunnelTrend(shareDetail)
          if (!isBlank(shareDetail['drill_state']['time_compare'])) {
            this.formComponent.timeCompare = [...this.formComponent.timeCompare, shareDetail['drill_state']['time_compare']];
          }
          this.exploreFormService.patchFormValues(shareDetail);
          this.preSubmit(tab ? this.tabList.indexOf(tab) : this.currentSelectedTabIndex);
          this.exploreFormService.unlock();
        },
        error => {
          this.notification.error(this.i18nText('explore.message.shareLinkError') || '分享链接有误。', '')
          this.exploreFormService.unlock();
          this.hideGlobalLoading()
        }
      );
  }

  initMeta() {
    if (!this.routerParams['table_id']) {
      this.notification.error(this.i18nText('explore.message.shareLinkError') || '分享链接有误。', '')
      return
    }
    setTimeout(() => {
      this.form.get('table').setValue(parseInt(this.routerParams['table_id'], 10));
    }, 0);
  }

  /**
   * 根据传入的cohort id，获取到对应的cohort详情信息
   * 解析之后把对应的值给到explore
   * 需要填充的参数有： start time | end time | dataset | filter name （cohort name）
   * 固定参数:
   * view: table
   * measure: func: count unique
   *          column: actor_user_id
   * filter:  key: actor_user_id
   *          func: in cohort
   *          value: cohort name
   */
  initCohort() {
    if (!this.routerParams['cohort_id']) {
      this.notification.error(this.i18nText('explore.message.shareLinkError') || '分享链接有误。', '')
      return
    }
    this.showGlobalLoading();
    this.exploreFormService.lock();
    /** 数据源变化，form表单被清空，所以需要先设置table */
    this.cohortService.getCohortDetail({cohort_id: this.routerParams['cohort_id']})
      .pipe(mergeMap(cohort => {
        return this.commonService.getDimensionCache({table_id: this.routerParams['table_id']})
          .pipe(map(dimension => ({cohort})))
      }))
      .subscribe(({cohort: v}) => {
        const timeOverride = v.time_override as TimeOverride;
        const start = dateMoment(timeOverride?.start || v?.time_filter?.start || d2);
        const end = dateMoment(timeOverride?.end || v?.time_filter?.end || d1);
        const exploreFormValue = deepCopy(this.form.getRawValue());
        delete exploreFormValue['table'];
        delete exploreFormValue['view'];
        exploreFormValue['drill_state']['start'] = {
          desc: start.format('YYYY-MM-DD HH:mm:ss'),
          time: start.valueOf()
        };
        exploreFormValue['drill_state']['end'] = {
          desc: end.format('YYYY-MM-DD HH:mm:ss'),
          time: end.valueOf()
        };
        exploreFormValue['drill_state']['aggregators'] = [
          {
            func: getMeasureFunc()[1],
            dim: exploreFormValue['drill_state']['actor_key'] as TableField,
            aggregator_title: getMeasureFunc()[1].name
          }
        ];
        exploreFormValue['drill_state']['filter_group'] = [
          {
            name: 'group_A',
            filter: {
              type: 'logical',
              operator: 'and',
              child_filters: [
                {
                  type: 'compare',
                  dim: exploreFormValue['drill_state']['actor_key'] as TableField,
                  operator: 'in_cohort',
                  values: [v['id']]
                }
              ]
            }
          }
        ];
        this.exploreFormService.patchFormValues(exploreFormValue);
        this.preSubmit(this.currentSelectedTabIndex, 'cohort');
        this.exploreFormService.unlock();
      }, error => {
      this.hideGlobalLoading();
        this.exploreFormService.unlock();
      });
  }

  generateShareParams() {
    return {detail: JSON.stringify({...this.form.getRawValue(), client_qid: ''})};
  }

  /**
   * 用户必须sumbit之后才能pin
   * 可能存在漏洞，当用户没有dashboard的时候，容易报错
   */
  pin() {
    const {formData, chartOriginData, queryParam, showPercent} = this.tabList[this.currentSelectedTabIndex];
    if (!formData || !chartOriginData) {
      this.msg.error(this.i18nText('explore.message.NotAllowPin.explore') || 'After the Explore can be pin to dashboard!')
      return
    }
    this.formModalService.showDashboardChartModal('New', {
      ...queryParam,
      query_info: formData
    }, {showPercent: showPercent}).subscribe()
  }

  saveToDashboard() {
    const {formData, chartOriginData, queryParam, showPercent} = this.tabList[this.currentSelectedTabIndex];
    if (!formData || !chartOriginData) {
      this.msg.error(this.i18nText('explore.message.NotAllowPin.explore') || 'After the Explore can be pin to dashboard!')
      return
    }
    this.formModalService.showDashboardChartModal(
      'Edit',
      {...queryParam, query_info: formData},
      {showPercent: showPercent},
      this.exploreService.formDashboard.id,
      this.exploreService.formDashboard.chart
    ).subscribe(v => {
      if (v?.status === 'Success' && v.data?.title) {
        this.curTab.title = v.data.title;
      }
    })
  }

  share() {
    this.showGlobalLoading()
    this.form.get('client_qid').setValue(getUuid());
    this.exploreService
      .share(this.generateShareParams())
      .subscribe(x => {
          // tslint:disable-next-line: max-line-length
          this.shareUrl = `${getUrlPrefix()}/q/${x['short_url']}`;
          this.isShareModalVisible = true;
          this.handleOkType = 'share';
          this.hideGlobalLoading()
        },
        error => {
          this.hideGlobalLoading()
        });
  }

  handleCancel(): void {
    if (this.handleOkType === 'share') {
      this.isShareModalVisible = false;
    } else {
      this.isPinModalVisible = false;
    }
  }

  copyToClipboard() {
    this.clipboardService.copyFromContent(
      this.shareUrl
    );
  }

  initTab(i?: number): void {
    const tab = this.getTabByIndex(i)
    if (i === this.currentSelectedTabIndex) {
      tab.formCache = this.form.getRawValue();
    }
    const newTab = this.createNewTab(false, 'READY', 0, null, '')
    this.tabList.push(newTab);
    /** 初始化form和图表 */
    if (!isBlank(i)) {
      newTab.formData = tab.formCache || tab.formData || this.exploreService.getTabData(tab.shortUrl).formData;
      this.currentSelectedTabIndex = this.tabList.length - 1;
    } else {
      this.currentSelectedTabIndex = this.tabList.length - 1;
      // 重新渲染表单组件，以此创建新的表单视图，避免更新；
      this.showForm = false;
      setTimeout(() => {
        this.showForm = true;
      })
    }
  }

  /** 新建tab */
  newTab(): void {
    this.router.navigate([location.pathname])
    this.initTab();
  }

  /** 复制tab */
  copyTab(i: number): void {
    this.initTab(i);
  }

  /** 关闭tab */
  closeTab(i: number): void {
    const tabs = this.tabList.splice(i, 1);
    if (i <= this.currentSelectedTabIndex) {
      this._currentSelectedTabIndex--;
      this.tabChange(this._currentSelectedTabIndex)
    }
    this.clearTabsCache(tabs)
  }

  createNewTab(loading: boolean, isSuccess: TabStatus, taskPercent: number, waitMessage: string, chart: any) {
    return {
      title: 'Tab ' + (Math.max(-1, ...this.tabList.map(i => +(i.title.match(/Tab (\d+)/)?.[1] || 0))) + 1),
      loading,
      is_success: isSuccess,
      task_percent: taskPercent,
      wait_message: waitMessage,
      chart,
      showPercent: false
    } as Tab;
  }

  setTab(tabIndex, loading: boolean, isSuccess: TabStatus) {
    this.getTabByIndex(tabIndex).loading = loading;
    this.getTabByIndex(tabIndex).is_success = isSuccess;
  }

  getTabByIndex(index: number): Tab {
    return this.tabList[index];
  }

  saveCurrentResult(tabIndex, valid) {
    return new Observable(subscriber => {
      if (!valid) {
        subscriber.next()
        subscriber.complete()
        return
      }
      const currFormData = deepCopy(this.form.getRawValue());
      const {formData, shortUrl, is_success, chartOriginData} = this.curTab;
      const notEqualQuery = formData && !isEqual({...currFormData, client_qid: ''}, {...formData, client_qid: ''});
      if (shortUrl && (is_success !== 'CANCEL' || chartOriginData) && notEqualQuery) { // 当前tab已有图表，新建Tab查询。
        const newIdx = this.tabList.push(this.createNewTab(true, 'READY', 0, null, '')) - 1;
        this.currentSelectedTabIndex = newIdx
        this.setTab(newIdx, true, 'READY')
        this.tabList[newIdx].formData = currFormData;
        subscriber.next()
        subscriber.complete()
      } else {
        this.setTab(tabIndex, true, 'READY');
        this.tabList[tabIndex].task_percent = 0;
        this.tabList[tabIndex].shortUrl = shortUrl || '';
        this.tabList[tabIndex].formData = currFormData;
        subscriber.next()
        subscriber.complete()
      }
    })
  }

  preSubmit(tabIndex: number, source: string = 'explorer') {
    this.hideGlobalLoading();
    this.form.get('client_qid').setValue(getUuid());
    validateForm(this.form)
      .pipe(delayWhen(val => this.saveCurrentResult(tabIndex, val)))
      .subscribe(valid => {
        if (!valid) {
          this.msg.error(this.i18nText('explore.message.formInvalid') || '表单填写有误')
          return
        }
        this.exploreService.expandFormSlider(false);
        this.getTabByIndex(tabIndex).formCache = null;
        if (source === 'dashboard') {
          this.curTab.title = this.exploreService.formDashboard.title;
        }
        this.exploreService.saveTabsToStorage(this.tabList)
        // 有查询结果时，新的查询信息在新建的tab中, 需要更新tabIndex
        tabIndex = this.currentSelectedTabIndex;
        // 当前tab无短链(新页面， 已有查询结果，新建tab再次发起请求) 或 当前tab短链不等URL上的短链.（）
        if (!this.tabList[tabIndex].shortUrl) {
          this.exploreService
            .share(this.generateShareParams())
            .subscribe(x => {
              this.tabList[tabIndex].shortUrl = x['short_url'];
              if (tabIndex === this.currentSelectedTabIndex) {
                this.router.navigate([location.pathname], {queryParams: {id: x['short_url']}})
              }
              this.exploreService.saveTabsToStorage(this.tabList)
            });
        }
        /** 真实查询使用的submit value */
        let submitValue = null;
        /** cohort填充需要做特殊处理 */
        if (this.urlFrom === 'cohort') {
          submitValue = getValid(this.form.getRawValue(), this.routerParams['cohort_id']);
        } else {
          submitValue = getValid(this.form.getRawValue());
        }
        this.settingsService.updateCustomSetting("lastTableId", submitValue.table).subscribe();
        if (submitValue.view === 'distribution') {
          if (submitValue.drill_state.distribute_param.distribution_by.func === Func.Unique) {
            submitValue.drill_state.distribute_param.distribution_by.dim = submitValue.drill_state.actor_key
            submitValue.drill_state.distribute_param.distribution_by.aggregator_title = 'count unique ' + submitValue.drill_state.actor_key.alias
          }
          submitValue.drill_state.aggregators = [submitValue['drill_state']['distribute_param']['distribution_by']];
        }

        submitValue = {
          ...submitValue,
          drill_state: {
            ...submitValue['drill_state'],
            relative_time: isRelativeTime(submitValue['drill_state']['start']['desc']) || isRelativeTime(submitValue['drill_state']['end']['desc']),
          },
          source_page: source,
          dashboard_filter: false,
          share_detail: this.generateShareParams().detail
        };
        this.submit(tabIndex, submitValue);
      })
  }

  submit(tabIndex: number, submitValue: any) {
    const startTime = Date.now();
    const reqTab = this.getTabByIndex(tabIndex);
    trimFromData(submitValue)
    reqTab.queryParam = submitValue;
    const poller = reqTab.subscription = this.exploreService
      .exploreChart(submitValue)
      .subscribe(x => {
          if (isBlank(x)) {
            this.stopQuery(reqTab, false, 'FAILED', startTime, poller);
            return;
          }
          reqTab.queryId = x.query_id;
          reqTab.task_percent = x['progress'] > reqTab.task_percent || reqTab.task_percent === 100 ? x['progress'] : reqTab.task_percent;
          reqTab.wait_message = x['msg'];
          tabIndex = this.tabList.indexOf(reqTab);
          switch (x['status']) {
            case 'success':
              this.setChart(tabIndex, x);
              this.stopQuery(reqTab, false, 'SUCCESS', startTime, poller);
              this.exploreService.saveTabData(this.tabList[tabIndex])
              break;
            case 'error':
              this.stopQuery(reqTab, false, 'FAILED', startTime, poller);
              break;
            case 'processing':
              break;
          }
        },
        () => {
          this.stopQuery(reqTab, false, 'FAILED', startTime, poller);
        })
  }

  cancelQuery(tabIndex) {
    const {subscription, is_success, queryId} = this.tabList[tabIndex];
    if (is_success === 'SUCCESS') return
    this.setTab(tabIndex, false, 'CANCEL');
    this.exploreService.delayCancelQuery(queryId).subscribe();
    this.notification.info(
      '取消查询',
      '',
      {nzDuration: 5000}
    );
    if (subscription) subscription.unsubscribe();
  }

  setChart(tabIndex, data) {
    if (!(data.result?.length) || data.result.every(v => !v.chart?.length || !v.data?.length)) {
      this.setTab(tabIndex, false, 'FAILED');
    }
    const tab = this.getTabByIndex(tabIndex)
    const view = tab.formData.view;
    if (view === 'path') {
      this.pathHeight = pathChartHeight(data)
    }
    // todo 原始逻辑替换删除 Path/Number/明细
    const chartSeries = this.exploreService.getSeries(data, view, tab.showPercent);
    tab.chart = chartSeries;
    tab.chartOriginData = data;
    if (!chartSeries) this.setTab(tabIndex, false, 'FAILED')
  }

  /** 结束查询，无论成功或失败 */
  stopQuery(tab: Tab, loading: boolean, isSuccess: TabStatus, startTime: number, poller: any, notTip?: boolean) {
    const tabIndex = this.tabList.indexOf(tab);
    this.setTab(tabIndex, loading, isSuccess);
    if (tabIndex === this.currentSelectedTabIndex) {
      this.form.markAsPristine({onlySelf: false})
    }
    if (isSuccess === 'SUCCESS') {
      tab.queryDuration = Date.now() - startTime;
    }
    if (!notTip) {
      this.createBasicNotification(startTime, this.tabList[tabIndex].title, tabIndex, isSuccess === 'SUCCESS');
    }
    poller && poller.unsubscribe();
  }

  createBasicNotification(startTime: number, title: string, index: number, success: boolean): void {
    let content = this.durationString(Date.now() - startTime);
    const status = success ? '查询成功' : '查询失败';
    if (!this.sysNotificationService.pageVisible || index !== this.currentSelectedTabIndex) {
      title += status;
      content += '。 点击查看详情'
    } else {
      title = status;
    }
    this.sysNotificationService.notification(title, content,
      {
        nzDuration: 5000,
        type: success ? 'success' : 'error',
        onClick: () => {
          if (index !== this._currentSelectedTabIndex) {
            if (this.sysNotificationService.pageVisible) {
              this.currentSelectedTabIndex = index;
            } else {
              this.pageShowCallback = [() => {
                setTimeout(() => {
                  this.currentSelectedTabIndex = index;
                })
              }]
            }
          }
        }
      })
  }

  durationString(duration: number) {
    return '耗时: ' + getDurationStr(duration)
  }

  showGlobalLoading() {
    if (this.loadingId) return
    this.loadingId = this.msg.loading(this.i18nText('explore.message.loading') || 'Loading...', {nzDuration: 0}).messageId;
  }

  hideGlobalLoading() {
    if (!this.loadingId) return
    this.msg.remove(this.loadingId);
    this.loadingId = null
  }

  tabChange(index: number) {
    if (!this.tabList[index]) return
    const {chart, shortUrl, loading, is_success, formData, formCache} = this.tabList[index];
    this.exploreFormService.lock();
    if (shortUrl) {
      this.router.navigate(
        [location.pathname],
        {queryParams: {id: this.tabList[index].shortUrl}}
      );
      if (!chart && !loading) {
        const cache = this.exploreService.getTabData(shortUrl);
        if (cache && (cache.chartOriginData || is_success === 'CANCEL')) {
          this.exploreFormService.patchFormValues(cache.formData);
          Object.assign(this.tabList[index], cache)
          if (is_success === 'CANCEL') {
            return;
          }
          this.setChart(index, cache.chartOriginData);
          this.setTab(index, false, 'SUCCESS');
        } else {
          if (is_success === 'FAILED' && formData) {
            // @ts-ignore
            this.exploreFormService.patchFormValues(formData as ChartQuery);
          } else {
            this.initShare(this.tabList[index])
          }
        }
      } else {
        this.exploreFormService.patchFormValues(
          this.tabList[index].formCache || // 用户操作后缓存
          this.tabList[index].formData || // 请求后的缓存
          this.exploreService.getTabData(shortUrl).formData
        );
      }
    } else {
      if (formCache || formData) {
        // @ts-ignore
        this.exploreFormService.patchFormValues((formCache || formData) as ChartQuery);
      }
      this.router.navigate([location.pathname])
    }
    this.exploreFormService.unlock();
  }

  titleChange(event, i) {
    this.tabList[i].title = event.target.value
    this.exploreService.saveTabsToStorage(this.tabList)
  }

  closeOthers(i) {
    this.closeAllToRight(i)
    this.closeAllToLeft(i)
  }

  closeAllToLeft(i) {
    const tabs = this.tabList.splice(0, i)
    this.clearTabsCache(tabs)
    this._currentSelectedTabIndex = 0;
  }

  closeAllToRight(i) {
    const tabs = this.tabList.splice(i + 1, this.tabList.length)
    this.clearTabsCache(tabs)
  }

  clearTabsCache(tabs: Tab[]) {
    tabs.forEach(i => {
      i.subscription?.unsubscribe();
      i.loading = false;
      if (!this.tabList.find(ii => i.shortUrl === ii.shortUrl))
        this.exploreService.clearSession(i.shortUrl)
    })
    this.exploreService.saveTabsToStorage(this.tabList)
  }

  moveFilterToBasicGroup(data) {
    if (data?.drill_state?.filter_group?.length === 1 && !data.drill_state.basic_group?.filter?.child_filters?.length) {
      data.drill_state.basic_group = data.drill_state.filter_group[0];
      data.drill_state.filter_group = [];
    }
  }

  fixDistributionData(data) {
    if (data.view === ViewStyle.distribution &&
      data.drill_state.distribute_param &&
      !data.drill_state.distribute_param.distribution_by) {
      data.drill_state.distribute_param.distribution_by = {dims: null, aggregator_title: 'count event'}
    }
  }

  fixRetentionData(data) {
    if ([ViewStyle.retention_tendency, ViewStyle.retention_matrix].includes(data.view)) {
      let retentionStartFilter: any;
      let retentionEndFilter: any;
      for (let i = 0; i < data.drill_state.filter_group.length; i++) {
        const item = data.drill_state.filter_group[i];
        if (item.name === 'start') {
          retentionStartFilter = item;
          data.drill_state.filter_group.splice(i, 1);
          i--;
        } else if (item.name === 'end') {
          retentionEndFilter = item;
          data.drill_state.filter_group.splice(i, 1);
          i--;
        }
      }
      if (retentionStartFilter) {
        data.drill_state.retentionStartFilter = retentionStartFilter || {};
      }
      if (retentionEndFilter) {
        data.drill_state.retentionEndFilter = retentionEndFilter || {};
      }
    }
  }

  fixFunnelTrend(data) {
    if (data.view === ViewStyle.funnel_trend) {
      data.drill_state.time_window = ['Days', 1]
    }
  }

  showDetailSwitch() {
    try {
      return [ViewStyle.time, ViewStyle.table, ViewStyle.distribution].includes(this.form?.get('view').value)
        && !!this.form?.get('drill_state.time_compare').value
    } catch (e) {
      return false
    }
  }

  comparePercentChange() {
    setTimeout(() => {
      let index = this.currentSelectedTabIndex
      if (this.tabList[index].chartOriginData && this.tabList[index].is_success === 'SUCCESS') {
        const showComparePercent = this.showDetailSwitch() && this.tabList[index].showPercent;
        this.tabList[index] = {...this.tabList[index], showPercent: showComparePercent}
        // todo 清除替换就逻辑
        this.tabList[index].chart = this.exploreService.getSeries(
          this.tabList[index].chartOriginData, this.tabList[index].formData.view, showComparePercent)
        this.exploreService.saveTabsToStorage(this.tabList)
      }
    })
  }

  download(type: 'image' | 'xlsx' | 'csv' | 'xls' | 'origin') {
    const view = this.curTab?.formData?.view;
    if (!view) return;
    this.chartComponent.download(type);
  }

  progressChange(percent) {
    this.curTab.task_percent = percent;
  }
}


function parseGroupByParam(param: string, timeKey: string): TableFieldParam[] {
  try {
    return (JSON.parse(param) as TableFieldParam[] || []).filter(i => i.alias !== timeKey);
  } catch (e) {
    return [];
  }
}
