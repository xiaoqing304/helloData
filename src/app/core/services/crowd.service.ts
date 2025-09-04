import {Injectable} from "@angular/core";
import {HttpClient, HttpErrorResponse, HttpHeaders, HttpParams,} from "@angular/common/http";
import {Observable, of, throwError} from "rxjs";
import {catchError, map, shareReplay} from "rxjs/operators";
import {
  AppTypeModel,
  BusinessTypeModel, CrowdHistory,
  CrowdListItemModel,
  CrowdNameSpaceModel, CrowdTableInfo,
  EmployeeModel, EventFlowModel, ExaminationOrder, ExaminationOrderDetail,
  MercuryEnumTypeModel,
  ModuleEventModel,
  PageViewModel,
  userIdListModel,
  userInfoModel
} from "../../interface/crowd";
import {TableField} from "../../interface/base";
import {ChartQueryResponse} from "../../interface/response";
import {TrackServerReqService} from "./track-server-req.service";

@Injectable({
  providedIn: "root",
})
export class CrowdService {
  constructor(private http: HttpClient, private tsr: TrackServerReqService) {
    tsr.appChange.subscribe(v => {
      this.crowdListCache$ = null;
    })
  }

  //获取画像人群列表 URL
  private getCrowdListURL = "/crowd/list?fetch_all=1";

  //分页拉取人群列表
   private getCrowdUserListURL = "/crowd/get_user_list"


  // 删除画像 URL
  private deleteCrowdURL = "/crowd/delete";
  private computeCrowdURL = "/crowd/operation_for_web";

  //下载画像 URL
  private downLoadCrowdURL = '/crowd/download_user_list'

  //获取所有页面事件 URL
  private getAllPageViewURL = "/api/v1/pages?appName=PUTONG";
  //获取所有模块事件 URL
  private getAllModuleEventURL = "/api/v1/modules?appName=PUTONG";
  //获取所有非UI类事件 URL
  private getAllOtherEventURL =
    "/api/v1/modules?appName=PUTONG&moduleActionType=SYSTEM";

  private getMercuryEnumURL = "/api/v1/enums?appName=PUTONG";

  //获取所有员工名单 URL
  private getAllEmployeesURL = "/api/v1/employees?appName=PUTONG";

  private crowdAddApiInstanceURL = "/crowd/add_api_instance";
  // 创建人群 URL
  private crowdCreateURL = "/crowd/create";
  // 更新人群 URL
  private crowdUpdateURL = "/crowd/update";
  // 人群详情 URL
  private crowdDetailURL = "/crowd/detail";
  private crowdNamespaceURL = "/crowd/list_namespace";
  private crowdEditHistory = "/crowd/operation_history";

  // 基础分析
  private crowdBasicAnalysisResultURL = "/report/feature_analysis";
  // 趋势分析折线图
  private crowdAnalysisTimeLineURL = "/report/time_analysis"
  // 指标分析
  private crowdMeasureAnalysisURL = "/report/measure_analysis"
  // 结果查询
  private crowdAnalysisResultURL = "/report/get_report_data"
  //用户信息
  private crowdUserInfo = "/crowd/user_info"
  //用户事件流
  private crowdUserEventFlow = "/crowd/user_events"
  private onlineRequest = '/crowd/online_request'
  private tableInfoList = '/crowd/list_datasource'
  private reportFieldsAPI = '/report/table_fields'
  private reportChartsAPI = '/report/charts'
  private reportCrowdBaseInfoAPI = '/report/basic_info'

  private crowdListCache$: Observable<CrowdListItemModel[]>;
  private pageViewCache$: Observable<PageViewModel[]>;
  private moduleViewCache$: Observable<ModuleEventModel[]>;
  private otherEventCache$: Observable<ModuleEventModel[]>;
  private employeesCache$: Observable<EmployeeModel[]>;
  private mercuryEnumCache$: Observable<Object>;
  private businessTypeCache$: Observable<BusinessTypeModel[]>;
  private appTypeCache$: Observable<AppTypeModel[]>;
  private crowdNamespaceURLCache$: Observable<CrowdNameSpaceModel[]>;

  headers = new HttpHeaders({
    "Content-Type":
      "application/json;application/x-www-form-urlencodeed; charset=utf-8",
  });

  handleError(error: HttpErrorResponse) {
    if (error.error instanceof ErrorEvent) {
      // A client-side or network error occurred. Handle it accordingly.
      console.error("An error occurred:", error.error.message);
    } else {
      // The backend returned an unsuccessful response code.
      // The response body may contain clues as to what went wrong,
      console.error(
        `Backend returned code ${error.status}, ` + `body was: ${error.error}`
      );
    }
    // return an observable with a user-facing error message
    return throwError("Something bad happened; please try again later.");
  }

  /** 获取所有画像人群列表 */
  public getCrowdListCache() {
    if (!this.crowdListCache$) {
      this.crowdListCache$ = this.http
        .get<CrowdListItemModel[]>(this.getCrowdListURL, {params: {project_id: '' + this.tsr.appId}})
        .pipe(shareReplay(1));
    }
    return this.crowdListCache$;
  }

  /* 刷新人群列表 */
  public refreshCrowdListCache() {
    this.crowdListCache$ = null;
    return this.getCrowdListCache();
  }

  public deleteCrowdWithId(id) {
    return this.http
      .get(this.deleteCrowdURL, { params: { crowd_id: id } })
      .pipe(shareReplay(1));
  }

  public downLoadCrowdWithId(crowd_id,timestamp){
    return this.http.get(this.downLoadCrowdURL,{params:{crowd_id,timestamp}})
  }

  public reCompute(id) {
    return this.http
      .get(this.computeCrowdURL, { params: { crowd_id: id , operation: 'recompute'} })
      .pipe(shareReplay(1));
  }

  /** 获取所有页面 */
  public getPageViewCache() {
    if (!this.pageViewCache$) {
      this.pageViewCache$ = this.http
        .get<PageViewModel[]>(this.getAllPageViewURL)
        .pipe(shareReplay(1));
    }
    return this.pageViewCache$;
  }

  /** 获取所有模块 */
  public getModuleViewCache() {
    if (!this.moduleViewCache$) {
      this.moduleViewCache$ = this.http
        .get<ModuleEventModel[]>(this.getAllModuleEventURL)
        .pipe(shareReplay(1));
    }
    return this.moduleViewCache$;
  }

  /** 获取所有非UI类事件 */
  public getOtherEventCache() {
    if (!this.otherEventCache$) {
      this.otherEventCache$ = this.http
        .get<ModuleEventModel[]>(this.getAllOtherEventURL)
        .pipe(shareReplay(1));
    }
    return this.otherEventCache$;
  }

  /** 获取所有员工信息 */
  public getEmployeesCache() {
    if (!this.employeesCache$) {
      this.employeesCache$ = this.http
        .get<EmployeeModel[]>(this.getAllEmployeesURL)
        .pipe(
          map((x) => {
            var models: EmployeeModel[] = [];
            for (let index = 0; index < x.length; index++) {
              const element = x[index];
              if (
                "employeeLdapName" in element &&
                element["employeeLdapName"]
              ) {
                models.push(element);
              }
            }
            return models;
          }),
          shareReplay(1)
        );
    }
    return this.employeesCache$;
  }

  private getMercuryEnumCache() {
    if (!this.mercuryEnumCache$) {
      this.mercuryEnumCache$ = this.http
        .get<MercuryEnumTypeModel>(this.getMercuryEnumURL)
        .pipe(shareReplay(1));
    }
    return this.mercuryEnumCache$;
  }

  /** 获取所有业务类型 */
  public getAllBusinessTypeCache() {
    if (!this.businessTypeCache$) {
      this.businessTypeCache$ = this.getMercuryEnumCache().pipe(
        map((x) => {
          var models: BusinessTypeModel[] = [];
          Object.keys(x["businessType"]).forEach((key) => {
            models.push({ key: key, name: x["businessType"][key] });
          });
          return models;
        })
      );
    }
    return this.businessTypeCache$;
  }

  /** 获取App列表 */
  public getAllAppTypeCache() {
    if (!this.appTypeCache$) {
      this.appTypeCache$ = this.getMercuryEnumCache().pipe(
        map((x) => {
          var models: AppTypeModel[] = [];
          Object.keys(x["appType"]).forEach((key) => {
            models.push({ key: key.toLowerCase(), name: x["appType"][key] });
          });
          return models;
        })
      );
    }
    return this.appTypeCache$;
  }

  public getAllNameSpace() {
    if (!this.crowdNamespaceURLCache$) {
      this.crowdNamespaceURLCache$ = this.http
        .get<CrowdNameSpaceModel[]>(this.crowdNamespaceURL)
        .pipe(shareReplay(1));
    }
    return this.crowdNamespaceURLCache$;
  }

  /** api 续约 */
  public addApiInstance(
    crowd_id: string,
    start_time: number,
    end_time: number
  ) {
    const params = {
      crowd_id: crowd_id,
      start_time: start_time.toString(),
      end_time: end_time.toString(),
    };
    const options = {
      headers: this.headers,
      params: new HttpParams({ fromObject: params }),
    };
    return this.http
      .get(this.crowdAddApiInstanceURL, options)
      .pipe(catchError(this.handleError));
  }

  /** 创建新人群 */
  public createNewCrowd(postData) {
    const options = {
      headers: this.headers,
    };
    return this.http
      .post(this.crowdCreateURL, JSON.stringify(postData), options)
      .pipe(catchError(this.handleError));
  }

  /** 更新人群 */
  public updateCrowd(postData) {
    const options = {
      headers: this.headers,
    };
    return this.http
      .post(this.crowdUpdateURL, JSON.stringify(postData), options)
      .pipe(catchError(this.handleError));
  }

  /** 获取人群详情 */
  public fetchCrowdDetail(id: string) {
    const options = {
      headers: this.headers,
      params: new HttpParams({ fromObject: { crowd_id: id } }),
    };
    return this.http
      .get<any>(this.crowdDetailURL, options)
      .pipe(catchError(this.handleError));
  }

  /** 基本人群报告 */
  public startBasicAnalysis(client_qid: string, crowd_id: string, vs_crowd_id?: number) {
    var query_params;
    if (!vs_crowd_id || vs_crowd_id < 0 ) {
      query_params = { crowd_id, client_qid };
    } else {
      query_params = { crowd_id, vs_crowd_id: vs_crowd_id.toString(), client_qid };
    }

    const options = {
      headers: this.headers,
    };
    return this.http
      .post(this.crowdBasicAnalysisResultURL, JSON.stringify(query_params), options)
      .pipe(catchError(this.handleError));
  }

  /** 人群指标报告 */
  public startMeasureAnalysis(client_qid: string, crowd_id: string, vs_crowd_id?: number) {
    var query_params;
    if (!vs_crowd_id || vs_crowd_id < 0 ) {
      query_params = { crowd_id, client_qid };
    } else {
      query_params = { crowd_id, vs_crowd_id: vs_crowd_id.toString(), client_qid };
    }

    const options = {
      headers: this.headers,
    };
    return this.http
      .post(this.crowdMeasureAnalysisURL, JSON.stringify(query_params), options)
      .pipe(catchError(this.handleError));
  }

  /* 趋势分析 */
  public startTimeLineAnalysisReport(crowd_id: string, begin_date: string, end_date: string, granularity: string, client_qid: string) {
    const query_params = { crowd_id, begin_date, end_date, granularity, client_qid };
    const options = {
      headers: this.headers,
    };
    return this.http
      .post(this.crowdAnalysisTimeLineURL, JSON.stringify(query_params), options)
      .pipe(catchError(this.handleError));
  }

  /* 获取异步请求结果 */
  public getReportData(query_client_qid: string, statement_id: number, report_type: string){
    const query_params = { query_client_qid, statement_id, report_type };
    const options = {
      headers: this.headers,
    };
    return this.http
      .post(this.crowdAnalysisResultURL, JSON.stringify(query_params), options)
      .pipe(catchError(this.handleError));
  }

  createExamination(param: {comment: string, crowd_id: number, jira_link: string}) {
    return this.http.put(this.onlineRequest, param)
  }
  approvalOrder(param: {agree: boolean, reply: string, crowd_id: number, id: number}) {
    return this.http.post(this.onlineRequest, param)
  }
  getExaminationDetail(id) {
    return this.http.get<ExaminationOrderDetail>(this.onlineRequest, {params: {id}})
  }
  getExaminationList() {
    return this.http.get<ExaminationOrder[]>(this.onlineRequest + 's', {params: {project_id: String(this.tsr.appId)}})
  }

  getTableInfoList() {
    return this.http.get<CrowdTableInfo[]>(this.tableInfoList)
  }

  getAnalysisDefaultFields(): Observable<TableField[]> {
    return this.http.get<{table_fields: TableField[]}>(this.reportFieldsAPI)
      .pipe(
        map(i => i?.table_fields.map(y => ({...y, name: y.alias, identifier: y.id, type: y.field_type })) || [])
      )
  }

  getAnalysisCharts(params) {
    return this.http.post<any[]>(this.reportChartsAPI, params)
  }

  getEditHistory(id: number) {
    return this.http.get<CrowdHistory[]>(`${this.crowdEditHistory}?crowd_id=${id}`)
  }

  getCrowdInfo(params, sessionId: string) {
    const options = {
      headers: new HttpHeaders({
        'Content-Type': 'application/json;charset=utf-8',
        'session-id': sessionId
      }),
    };
    return this.http.post<ChartQueryResponse>(
      this.reportCrowdBaseInfoAPI,
      JSON.stringify(params),
      options
    );
  }

  getCrowdUserList(crowd_id: string,page_num: number,page_size: number,timestamp: string){
    return this.http.get<userIdListModel>(this.getCrowdUserListURL,{params:{crowd_id,page_num:page_num.toString(),page_size:page_size.toString(),timestamp}})
  }

  getUserInfo(user_id: string){
    return this.http.get<userInfoModel[]>(this.crowdUserInfo,{params:{project_id :this.tsr.appId + '',user_id}})
  }

  getUserEventFlow(user_id: string,begin_date:string,end_date:string,event_names :any,event_types:any){
    return this.http.post<{result:EventFlowModel[],start:string}>(this.crowdUserEventFlow,{project_id :this.tsr.appId + '',user_id,event_names,event_types,begin_date,end_date})
  }


}
