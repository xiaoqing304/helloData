import {Injectable, NgZone} from '@angular/core';
import {HttpClient, HttpErrorResponse, HttpHeaders, HttpParams} from '@angular/common/http';
import {catchError, distinctUntilChanged, map, mergeMap, shareReplay, tap} from 'rxjs/operators';
import {BehaviorSubject, combineLatest, forkJoin, Observable, of, Subscription, throwError} from 'rxjs';
import {fixEmptyFilterGroup, fixFilterData, fixTimeField} from 'src/app/shared/utils/unit';
import {DatePipe} from '@angular/common';
import {deepCopy} from '@delon/util';
import {explorePathOptions} from './options';
import {FunctionQueue} from "../../shared/utils/taskQueue";
import {Router} from "@angular/router";
import {BackRequestService} from "./back-request.service";
import {Filter, FilterGroup, FilterType, Func, ViewStyle} from "../../interface/base";
import {AggregatorParam, ChartQuery, ChartQueryParamInfo} from "../../interface/query";
import {getSourcePage, getUuid, isValidNumber} from "../../shared/utils/generator";
import {CommonService} from "./common.service";
import {getDistributionValue, tableFieldCompareWith} from "../../shared/utils/form";
import {FunnelService} from "./funnel.service";
import {
  ChartDataResponse,
  ChartProcessingResponse,
  ChartQueryResponse,
  ChartResponse,
  ChartResponseData,
  ChartResponseStatus
} from "../../interface/response";
import {ABInfo, Experiment} from "../../interface/ab";
import {SettingsService} from "./settings.service";
import {getTimeColFromQuery} from "../../shared/utils/preprocess";
import {DataSource} from "../../shared/tt-chart/chart";
import {TrackServerReqService} from "./track-server-req.service";

export type TabStatus = 'SUCCESS' | 'FAILED' | 'READY' | 'CANCEL';

export interface Tab {
  title?: string;
  loading: boolean;
  is_success: TabStatus;
  task_percent: number;
  wait_message: string;
  chart: any; // 图表类型不同，chart值不同
  chartOriginData: any;
  subscription: Subscription;
  queryParam: any; // query_chart 请求body
  formData: { [key: string]: any }; // form原始数据
  formCache: { [key: string]: any }; // 用户操作form后缓存
  shortUrl: string;
  showPercent: boolean;
  queryId?: string;
  queryDuration?: number;
}

const TAB_KEY = 'TAB_LIST_DATA_ARR'

@Injectable({
  providedIn: 'root'
})
export class ExploreService {
  constructor(
    private http: HttpClient,
    private router: Router,
    private backRequestService: BackRequestService,
    private commonService: CommonService,
    private settingsService: SettingsService,
    private tsr: TrackServerReqService,
    private funnelService: FunnelService,
    private ngZone: NgZone,
  ) {
  }

  private queryChartUrl = '/explorer/query_chart';
  private getChartDataUrl = '/explorer/get_chart_data';
  private shareUrl = '/explorer/share';
  private shareDetailUrl = '/explorer/share/detail';
  private delayCancelUrl = '/explorer/cancel_query';
  private cancelUrl = '/explorer/cancel_query_rightnow';
  private experimentURL = '/ab_test/experiments';
  private abInfosUrl = '/ab_test/ab_infos';

  headers = new HttpHeaders({
    'Content-Type':
      'application/json;application/x-www-form-urlencodeed; charset=utf-8'
  });

  datePipe = new DatePipe('en-US');
  shareCache$: { [k: string]: Observable<{ detail: string }> } = {}
  abCache$: { [k: string]: Observable<ABInfo[]> } = {}

  formDashboard: { chart: string, id: string, title?: string };
  queue = new FunctionQueue();
  private expandSubject = new BehaviorSubject<boolean>(false);
  expandFilter$ = this.expandSubject.asObservable().pipe(distinctUntilChanged())

  expandFormSlider(expand: boolean) {
    this.ngZone.runOutsideAngular(() => {
      this.expandSubject.next(!!expand);
    })
  }

  get timezone(){
    return this.tsr.timezone
  }

  private queryStatementMap: { [queryId: string]: ChartQueryResponse } = {};

  handleError(error: HttpErrorResponse) {
    if (error.error instanceof ErrorEvent) {
      // A client-side or network error occurred. Handle it accordingly.
      console.error('An error occurred:', error.error.message);
    } else {
      // The backend returned an unsuccessful response code.
      // The response body may contain clues as to what went wrong,
      console.error(`Backend returned code ${error.status}, ` + `body was: ${error.error}`);
    }
    // return an observable with a user-facing error message
    return throwError('Something bad happened; please try again later.');
  }

  /**
   * 不纯净的方法，会修改传入参数用于请求信息补全及后续可视化。
   * */
  exploreChart(param: ChartQuery, disableAutoTopN?: boolean): Observable<ChartResponseData> {
    if (param.drill_state.aggregators?.length > 1 && param.drill_state.filter_group?.length > 1) {
      return this.splitExploreChart(param, disableAutoTopN)
    }
    return this.fixQuery(param)
      .pipe(mergeMap(v => {
        if (param.view === ViewStyle.distribution) {
          return this.exploreDistribution(v)
        } else {
          return this.queryChart2(this.setParamInfo(param), disableAutoTopN);
        }
      }))
  }

  private setDimensionValueInfo(params: ChartQuery) {
    const groupBy = params.drill_state.group_by || [];
    if (groupBy.length) {
      return forkJoin(groupBy.map(i =>
          i.time_key ? of({}) :
            this.commonService.getFieldValueCache(params.table, i.identifier || i.id)
              .pipe(map(values => values.reduce((res, item) => {
                res[item.value] = item.desc || item.value;
                return res;
              }, {})))
        )
      ).pipe(map(v => {
        params.dimValueMap = v.reduce((res, item, i) => {
          res[groupBy[i].alias] = item;
          return res;
        }, {});
        return params
      })).pipe(catchError(e => of(params)))
    } else {
      return of(params)
    }
  }

  private splitExploreChart(param: ChartQuery, disableAutoTopN?: boolean) {
    return combineLatest(...param.drill_state.aggregators.map(ag => {
      const p = deepCopy(param) as ChartQuery;
      p.drill_state.aggregators = [ag]
      return this.exploreChart(p, disableAutoTopN);
    })).pipe(mergeMap((data: ChartResponseData[]) => {
      if (data.every(i => i.status === ChartResponseStatus.SUCCESS)) {
        return of(data.reduce((res, item) => {
          const ds = {...res.dataSource} as DataSource;
          const ds1 = item.dataSource as DataSource;
          ds.columnValues.measure = ds.columnValues.measure.concat(ds1.columnValues.measure)
          ds.data = ds.data.concat(ds1.data);
          return {...res, dataSource: ds};
        }));
      } else if (data.some(i => i.status === ChartResponseStatus.ERR)) {
        return throwError({msg: 'QueryError', data})
      } else {
        return of(data.reduce((res, item) => {
          if (item.status === ChartResponseStatus.WAIT) {
            if (item['msg']) {
              res.queueCount++
            } else {
              res.processingCount++
              res.data.progress = item.progress < res.data.progress ? item.progress : res.data.progress;
            }
          } else if (item.status === ChartResponseStatus.SUCCESS) {
            res.successCount++;
          }
          res.data.query_id += item.query_id + ','
          res.data.msg = res.queueCount ? `任务分拆查询，排队中:${res.processingCount}, 查询中:${res.processingCount}, 已完成：${res.successCount}` : ''
          return res;
        }, {
          data: {
            cached_result :false,
            msg: '', // 排队中提示；不排队为 ''
            progress: 100,
            query_id: '',
            hit_cache: false,
            status: ChartResponseStatus.WAIT
          } as ChartProcessingResponse,
          queueCount: 0,
          processingCount: 0,
          successCount: 0
        }).data)
      }

    }))
  }

  fixQuery(param: ChartQuery): Observable<ChartQuery> {
    return this.commonService.getDimensionCache({table_id: String(param.table)})
      .pipe(
        map(fields => {
          if (!param.drill_state.time_key) {
            param.drill_state.time_key = fields.find(i => i.time_key)
          }
          if (!param.drill_state.actor_key?.alias) {
            param.drill_state.actor_key = fields.find(i => i.actor_key);
          }
          fixTimeField(param.drill_state.start, this.timezone);
          fixTimeField(param.drill_state.end, this.timezone);
          param.drill_state.aggregators?.forEach(agg => {
            if (agg.dim) {
              // 补全指标信息用于图表展示
              Object.assign(agg.dim, fields.find(i => tableFieldCompareWith(agg.dim, i)) || {})
            }
          })
          return param;
        })
      )
      .pipe(mergeMap(param => {
        if (param.view.includes('funnel') && !param.drill_state.funnel_param.detail) {
          return this.funnelService.getFunnelDetail({funnel_id: param.drill_state.funnel_param.funnel_id})
            .pipe(map(v => {
              param.drill_state.funnel_param.detail = v;
              return param;
            }))
        } else {
          return of(param)
        }
      }))
      .pipe(mergeMap(v => this.setDimensionValueInfo(v)))
  }

  setParamInfo(param: ChartQuery): ChartQueryParamInfo {
    // const {tryClickhouse} = this.settingsService;
    return {
      ...param,
      drill_state: {...param.drill_state, tryClickhouse: true},
      client_qid: getUuid(),
      source_page: getSourcePage(),
    }
  }

  /**
   * 包含完整的查询过程：queryChart + 轮询getChartData
   * */
  queryChart2(
    queryParams: ChartQueryParamInfo,
    disableAutoTopN?: boolean,
    queryFunction?: (query: ChartQueryParamInfo, sessionId: string) => Observable<ChartQueryResponse>
  ) {
    const sendQuery = (workerSession: string) => typeof queryFunction === 'function' ? queryFunction(queryParams, workerSession) :
      this.queryChart(this.adapterTimeQueryParam(queryParams, disableAutoTopN), workerSession)
        .pipe(tap(v => this.queryStatementMap[queryParams.client_qid] = v))
    return this.backRequestService.createSocketClient().pipe(
      mergeMap(
        v => combineLatest(this.getChartData(queryParams), sendQuery(v))
          .pipe(map(([data, statementInfo]) => data))
      ),
      catchError(e => {
        console.error(e);
        if (e === 'NOT_USE_WORKER') {
          return sendQuery('').pipe(
            mergeMap(v => this.getChartData({...queryParams, ...v}))
          )
        }
        this.backRequestService.closeQuery(queryParams.client_qid);
        delete this.queryStatementMap[queryParams.client_qid];
        return throwError(e)
      }),
      tap(v => v, e => e, () => delete this.queryStatementMap[queryParams.client_qid])
    )
  }

  exploreDistribution(param: ChartQuery) {
    const distributionParam = param.drill_state.distribute_param;
    const max = getDistributionValue('max', distributionParam);
    const min = getDistributionValue('min', distributionParam);
    if (!isValidNumber(max) || !isValidNumber(min)) {
      return this.exploreDistributionMaxMin(param, max, min);
    } else {
      distributionParam.max = max;
      distributionParam.min = min;
      return this.queryChart2(this.setParamInfo(param))
    }
  }

  /**
   * 分布的Max Min缺省时 先查询MaxMin；
   * */
  exploreDistributionMaxMin(param: ChartQuery, max: number, min: number) {
    const preParam = deepCopy(param) as ChartQuery;
    const distributionParam = param.drill_state.distribute_param;
    const field = param.drill_state.group_by[0];
    // @ts-ignore
    preParam.view = 'distribute_pre';
    preParam.drill_state.group_by = [];
    preParam.drill_state.time_compare = null;
    if (preParam.drill_state.filter_group.length > 1) {
      preParam.drill_state.filter_group = [];
    }
    const aggs = preParam.drill_state.aggregators = [] as AggregatorParam[];
    if ('step_interval' in distributionParam) {
      preParam.drill_state.distribute_param.step_interval = null;
      if (!isValidNumber(max)) aggs.push({func: Func.Percentile, dim: field, percent_num: 95, aggregator_title: 'max'});
      if (!isValidNumber(min)) aggs.push({func: Func.Percentile, dim: field, percent_num: 5, aggregator_title: 'min'});
    } else {
      if (!isValidNumber(max)) aggs.push({func: Func.Maximum, dim: field, aggregator_title: 'max'});
      if (!isValidNumber(min)) aggs.push({func: Func.Minimum, dim: field, aggregator_title: 'min'});
    }
    return this.queryChart2(this.setParamInfo(preParam))
      .pipe(
        mergeMap(res => {
          if (res && res.status === 'success') {
            distributionParam.max = max;
            distributionParam.min = min;
            res.aggregators.forEach((k, i) => {
              k = k.split(' ')[0]
              distributionParam[k] = res.result[i].data.value;
            })
            return this.queryChart2(this.setParamInfo(param))
          } else {
            return of(res);
          }
        })
      )
  }


  getSeries(data: {}, view: ViewStyle, showComparePercent?: boolean): any {
    if (!data['result']) return
    switch (view) {
      case ViewStyle.time:
        return {}
      // return exploreTimeOptions(this.getTimeChart(data, showComparePercent), showComparePercent);
      case ViewStyle.table:
        return {}
      // return this.getTableChart(data, showComparePercent);
      case ViewStyle.number:
        return {}
      // return this.getNumberChart(data);
      case ViewStyle.distribution:
        return {}
      // return exploreDistributionOptions(this.getDistributionChart(data, showComparePercent), showComparePercent);
      case ViewStyle.pie:
        return {}
      // return this.getPieChart(data).map(x => explorePieOptions(x));
      case ViewStyle.bar:
        return {}
      // return exploreBarOptions(this.getBarChart(data, showComparePercent), showComparePercent);
      case ViewStyle.samples:
        return {}
      // return this.getSampleChart(data);
      case ViewStyle.path:
        return explorePathOptions(data);
      default:
        return null;
    }
  }

  adapterTimeQueryParam(queryParams, disableAutoTopN?: boolean) {
    const timeCol = getTimeColFromQuery(queryParams)
    if (queryParams.view === ViewStyle.box) {
      const {dim, min, low, center, high, max, avg} = queryParams.drill_state.box_setting;
      queryParams.drill_state.aggregators = [{
        func: Func.Percentile,
        dim,
        percent_num: [min, low, center, high, max],
        title: Func.Percentile + ' ' + dim.alias
      }];
      if (avg) {
        queryParams.drill_state.aggregators.push({
          func: Func.Average,
          dim,
          aggregator_title: Func.Average + ' ' + dim.alias
        });
      }
      if (!queryParams.drill_state.group_by.find(i => i.alias === timeCol)) {
        if (!queryParams.drill_state.time_key) {
          const formData = JSON.parse(queryParams.share_detail || '{}');
          queryParams.drill_state.time_key = formData?.drill_state?.time_key
        }
        queryParams.drill_state.group_by.push(queryParams.drill_state.time_key)
      }
      queryParams = {...queryParams, view: 'time_line'}
    } else if (['table', 'pie', 'bar', 'stair', 'number'].includes(queryParams.view) || queryParams.view.includes('geo')) {
      if (!disableAutoTopN && queryParams.view === 'table') {
        queryParams.drill_state.display_param = {combine_after_top: 100000000}
      }
      if (!queryParams.drill_state?.display_param?.combine_after_top) {
        queryParams.drill_state.display_param = {
          combine_after_top: 10
        }
      }
      if (queryParams.view.startsWith('geo') && queryParams.view.endsWith('trend')) {
        queryParams.drill_state.time_window = 3600 * 24 * 1000;
      } else if (queryParams.view !== 'table') {
        queryParams.drill_state.time_window = 'off'
      }
      queryParams = {...queryParams, view: 'time_line'}
      if (!queryParams.drill_state.group_by.find(i => i.alias === timeCol)) {
        if (!queryParams.drill_state.time_key) {
          const formData = JSON.parse(queryParams.share_detail || '{}');
          queryParams.drill_state.time_key = formData?.drill_state?.time_key
        }
        queryParams.drill_state.group_by.push(queryParams.drill_state.time_key)
      }
    }
    if (['funnel', 'distribution', 'path'].includes(queryParams.view)) {
      queryParams.drill_state.time_window = 'off'
    }
    if (queryParams.view === 'funnel_trend') {
      queryParams = {...queryParams, view: 'funnel'}
      queryParams.drill_state.time_window = 3600 * 24 * 1000;
    }
    if (queryParams.drill_state.basic_group?.filter?.child_filters?.length) {
      if (!queryParams.drill_state.filter_group?.length) {
        queryParams.drill_state.filter_group = [{
          name: '',
          filter: {
            operator: 'and',
            type: 'logical',
            child_filters: []
          }
        }]
      }


      queryParams.drill_state.filter_group?.forEach(item => this.mergeFilterGroup(item, queryParams.drill_state.basic_group))
    }
    queryParams.drill_state.filter_group = fixEmptyFilterGroup(queryParams.drill_state.filter_group);

    if (queryParams.drill_state.aggregators?.length) {
      queryParams.drill_state.aggregators = queryParams.drill_state.aggregators.map(item => {
        if (item.func === Func.Percentile) {
          return {...item, percent_num: typeof item.percent_num === "number" ? [item.percent_num] : item.percent_num}
        } else if (item.func === Func.Unique && !item.dim?.alias) {
          return {...item, dim: queryParams.drill_state.actor_key, percent_num: null}
        } else {
          return {...item, percent_num: null}
        }
      })
    }
    return queryParams
  }

  queryChart(queryParams: ChartQueryParamInfo, sessionId: string) {
    const options = {
      headers: new HttpHeaders({
        'Content-Type': 'application/json;charset=utf-8',
        'session-id': sessionId
      }),
    };
    return this.http.post<ChartQueryResponse>(
      this.queryChartUrl,
      {...queryParams, dimValueMap: null},
      options
    ).pipe(mergeMap(v => v ? of(v) : throwError('服务端错误')));
  }

  delayCancelQuery(queryId: string) {
    if (!this.queryStatementMap[queryId]) {
      return of('statement不存在，queryID：' + queryId)
    }
    return this.cancelQueryChart(this.queryStatementMap[queryId], true)
      .pipe(tap(v => this.backRequestService.closeQuery(queryId)))
  }

  cancelQueryChart(queryParams: ChartQueryResponse, delay?: boolean) {
    const options = {
      headers: this.headers
    };
    return this.http
      .post(
        delay ? this.delayCancelUrl : this.cancelUrl,
        JSON.stringify(queryParams),
        options
      )
      .pipe(catchError(this.handleError));
  }

  getChartData(query: ChartQueryParamInfo) {
    return this.backRequestService.fetchChartData<ChartResponse['data']>(this.getChartDataUrl, query)
  }

  share(queryParams) {
    const options = {
      headers: this.headers
    };
    return this.http
      .post(
        this.shareUrl,
        JSON.stringify(queryParams),
        options
      )
      .pipe(catchError(this.handleError));
  }

  shareDetail(queryParams) {
    if (!this.shareCache$[queryParams.short_url]) {
      const options = {
        params: new HttpParams({
          fromObject: queryParams
        })
      };
      this.shareCache$[queryParams.short_url] = this.http
        .get<{ detail: string }>(this.shareDetailUrl, options)
        .pipe(shareReplay(1));
    }
    return this.shareCache$[queryParams.short_url];
  }

  saveTabsToStorage(tabList: Tab[]) {
    const dataArr = []
    tabList.forEach((tab, i) => {
      dataArr.push({
        title: tab.title,
        shortUrl: tab.shortUrl,
        showPercent: tab.showPercent
      })
      if (tab.shortUrl) {
        this.saveTabData(tab)
      }
    })
    try {
      sessionStorage.setItem(TAB_KEY + location.pathname, JSON.stringify(dataArr))
    } catch (e) {
      console.error(e)
    }
  }

  clearSession(shortUrl) {
    sessionStorage.removeItem(shortUrl)
  }

  clearCacheReload() {
    sessionStorage.clear()
    location.reload()
  }

  saveTabData({formData, is_success, shortUrl, showPercent, queryParam, chartOriginData}: Tab) {
    try {
      if (is_success === 'SUCCESS') {
        sessionStorage.setItem(shortUrl, JSON.stringify({
          chartOriginData,
          queryParam,
          showPercent,
          formData
        }))
      }
    } catch (e) {
      console.error(e)
    }
  }

  getTabData(shortUrl) {
    try {
      const dataStr = sessionStorage.getItem(shortUrl)
      return dataStr && JSON.parse(dataStr)
    } catch (e) {
      console.error(e)
      return null
    }
  }

  getTabsFromStorage(): Tab[] {
    try {
      const dataArr = JSON.parse(sessionStorage.getItem(TAB_KEY + location.pathname)) || []
      return dataArr.map(({shortUrl, showPercent, title}) => (
        {
          title: typeof title === 'string' ? title : title?.title,
          loading: false,
          is_success: 'READY',
          task_percent: 0,
          wait_message: '',
          chart: null,
          subscription: null,
          queryParams: null,
          formData: null,
          showPercent: !!showPercent,
          shortUrl
        }
      ))
    } catch (e) {
      return []
    }
  }

  getTableStorage() {
    return this.settingsService.getDefaultTableId();
  }

  reload() {
    const path = location.href.replace(location.origin, '');
    this.router.navigateByUrl('/').then(v => {
      this.router.navigateByUrl(path, {replaceUrl: true})
    })
  }

  getExperiments() {
    return this.http.get<Experiment[]>(this.experimentURL)
  }

  getAbInfoList(id: number) {
    if (!this.abCache$[id]) {
      this.abCache$[id] = this.http.get<ABInfo[]>(this.abInfosUrl + '?experiment_id=' + id)
        .pipe(shareReplay(1));
    }
    return this.abCache$[id];
  }

  mergeFilterGroup(source: FilterGroup, other: FilterGroup) {
    if (!source) {
      return;
    }
    const otherChildren = fixFilterData(other?.filter)?.child_filters || [];
    const merged: Filter = {
      type: FilterType.Logical,
      operator: 'and',
      child_filters: [
        source.filter,
        {...other.filter, child_filters: otherChildren}
      ]
    }
    source.filter = merged;
  }
}
