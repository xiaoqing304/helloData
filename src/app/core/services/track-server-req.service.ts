import {Injectable} from '@angular/core';
import {HttpClient, HttpHeaders, HttpParams} from "@angular/common/http";
import {environment} from '../../../environments/environment';
import {catchError, filter, map, mergeMap, shareReplay, tap} from "rxjs/operators";
import {ResponseData, TrackResponse} from "../../interface/response";
import {BehaviorSubject, forkJoin, Observable, of, Subscription, throwError} from "rxjs";
import {NzModalService} from "ng-zorro-antd";
import {NzModalRef} from "ng-zorro-antd/modal";
import {AgeisUser} from "../../interface/base";
import {
  AppInfo,
  AutoTrackSnapshot,
  BusinessLabelDetail,
  ClientSource,
  DeviceAutoTrackSnapshot,
  DeviceIdInfo,
  EventStatus,
  EventValidationInfo,
  ITrackEvent,
  TrackEventFormValue,
  TrackEventsSearchParam,
  UserEventParams,
  VariableInfo,
  VariableUpdateInfo,
  PredefinedMetricInfo,
  LabelParamsInfo,
  EventsCombineInfo,
  EventsCombineDetailInfo,
  EnumInfo,
  CreateEnumParams,
  TrackEventVersionInfo
} from "../../interface/track-meta";
import {ActivatedRoute} from "@angular/router";
import {
  APP_LIST,
  BATCH_RELATION_BUSINESS,
  DELETE_LABEL,
  BUSINESS_LABEL_LIST,
  CRATE_TRACK_EVENT,
  EVENT_PV_TREND,
  EVENTS_LIST,
  GET_USER,
  LOG_INFO,
  REPORT_EVENTS,
  REPORT_QUERY,
  SAVE_USER,
  UPDATE_TRACK_EVENT,
  UPLOAD_IMAGE,
  UPLOAD_FILE,
  VALIDATION_QUERY,
  SAVE_EVENT_STATUS,
  DELETE_BUSINESS,
  EVENT_DETAIL_BY_ID,
  DEVICE_ID,
  UPDATE_VARIABLE,
  CREATE_VARIABLE,
  VARIABLE_LIST,
  DELETE_VARIABLE,
  TABLE_FIELDS,
  VALIDATION_REGISTER,
  DOWNLOAD_EXCEL,
  CREATE_UPDATE_LABEL, ERROR_SILENT,EVENTS_COMBINE_LIST, EVENTS_COMBINE_UPDATE, EVENTS_COMBINE_CREATE, EVENTS_COMBINE_DELETE, EVENTS_COMBINE_DETAIL, CREATE_ENUM, UPDATE_ENUM, DELETE_ENUM_BY_ID, VARIABLE_ENUM_LIST, EVENT_VERSION_BY_ID
} from "../api";
import {getUrlQuery} from "../../shared/utils/cookie";
import {dateMoment} from "../../shared/tt-chart/chart/utils";
import {DataSource} from "../../shared/tt-chart/chart";
import {formatNumber} from "../../shared/utils/unit";


@Injectable({
  providedIn: 'root'
})
export class TrackServerReqService {

  private firstLoad = true;
  private redirectTipRef: NzModalRef;
  private currentAppId: number;
  private appList: AppInfo[] = [];
  private ageisUser: AgeisUser;
  private loaded = new BehaviorSubject<boolean>(false);
  private app = new BehaviorSubject<number>(null);
  private infoReq: Subscription;
  private labelsCache: Observable<BusinessLabelDetail[]>;
  private k: number;
  private maintainersUrl = '/maintainers'
  maintainers: {sso_account: string; ldap_name: string}[] = [];

  constructor(
    private http: HttpClient,
    private activatedRoute: ActivatedRoute,
    private nzModalService: NzModalService
  ) {

  }

  get validateReportId() {
    return this.k;
  }

  get ageisUserInfo() {
    return this.ageisUser;
  }

  get appId() {
    return this.currentAppId;
  }

  get currentApp(): AppInfo {
    return this.appList.find(i => i.projectId === this.currentAppId)
  }

  get appChange() {
    return this.app.asObservable().pipe(filter(i => !!i));
  }

  get timezone(){
    return this.currentApp.defaultTimeZone
  }

  private loadInitialInfo() {
    this.infoReq = forkJoin([
      this.getAppList(),
      this.checkLogin(),
      this.getUserInfo(),
      this.getMaintainers()
    ]).subscribe(([v]) => {
      const appId = getUrlQuery('app', location.href) || localStorage.getItem('app') || v[0]?.projectId;
      this.createValidateReportKey();
      this.changeCurrentApp(+appId);
      this.loaded.next(true);
    }, err => {
      this.loaded.error(err);
    })
  }

  createValidateReportKey() {
    this.k = this.ageisUser.momoid + Date.now()
  }

  initialComplete() {
    if (!this.infoReq) {
      this.loadInitialInfo();
    }
    return this.loaded.asObservable().pipe(filter(v => v));
  }

  changeCurrentApp(id: number, disTrigger?: boolean) {
    id = this.appList.some(i => i.projectId === id) ? id : this.appList[0]?.projectId;
    this.currentAppId = id;
    this.labelsCache = null;
    localStorage.setItem('app', '' + id)
    if (!disTrigger) {
      this.app.next(id);
    }
  }

  private appListCache: Observable<AppInfo[]>;

  getMaintainers() {
    return this.http.get(this.maintainersUrl).pipe(tap((list: any[]) => {
      this.maintainers = list;
    }))
  }
  getAppList(): Observable<AppInfo[]> {
    if (!this.appListCache) {
      this.appListCache = this.http.get<AppInfo[]>(APP_LIST, {headers: {ERROR_SILENT}})
        .pipe(map(v => this.appList = v), shareReplay(1))
    }
    return this.appListCache.pipe(catchError(err => of([])));
  }

  checkLogin() {
    return this.post<Omit<AgeisUser, 'photo'>>(LOG_INFO, null, {headers: {ERROR_SILENT}})
      .pipe(tap((user) => {
        const {name, momoid, email} = this.ageisUser = user;
        this.saveUser({name, momoid, email})
      }))
  }

  saveUser(user: Omit<AgeisUser, 'permissions'>) {
    return this.post(SAVE_USER, user).subscribe()
  }

  getUserInfo() {
    return this.post<AgeisUser>(GET_USER, null,{headers: {ERROR_SILENT}}).pipe(tap(v => this.ageisUser = v))
  }

  startRegister(deviceId: string) {
    return this.post<true | false>(VALIDATION_REGISTER, {
      reportId: this.k,
      scheme: this.currentApp.projectScheme,
      deviceId
    })
  }

  getTrackEvent(params: Partial<TrackEventsSearchParam>) {
    return this.requestAfterInitial(() => this.post<{ eventInfoList: ITrackEvent[] }>(EVENTS_LIST, {
      ...params,
      projectId: this.currentAppId
    }))
  }


  autoTrackQuery(): Observable<DeviceAutoTrackSnapshot | null> {
    return this.requestAfterInitial(() => this.post<string>(REPORT_QUERY, {
      projectScheme: this.currentApp.projectScheme,
      reportId: this.ageisUser.momoid
    }))
      .pipe(map(v => {
        let res: DeviceAutoTrackSnapshot = null;
        try {
          const {ios, android} = JSON.parse(v) as AutoTrackSnapshot;
          if (ios.defKey) {
            res = JSON.parse(ios.defKey) as DeviceAutoTrackSnapshot;
            res.clientSource = ClientSource.iOS;
          } else if (android.defKey) {
            res = JSON.parse(android.defKey) as DeviceAutoTrackSnapshot;
            res.clientSource = ClientSource.Android
          }
        } catch (e) {
          console.error(e)
        }
        return res;
      }))
  }

  getTrackEvents(pageId: string, elementId?: string) {
    const params: any = {projectId: this.currentAppId, pageId};
    if (elementId) {
      params.elementId = elementId;
    }
    return this.requestAfterInitial(() =>
      this.post<ITrackEvent[]>(REPORT_EVENTS, params))
  }


  getBusinessLabels(noCache?: any) {
    if (!this.labelsCache || noCache) {
      this.labelsCache = this.requestAfterInitial(() =>
        this.post<{ labelInfoList: BusinessLabelDetail[] }>(BUSINESS_LABEL_LIST, {projectId: this.currentAppId}))
        .pipe(map(v => v.labelInfoList), shareReplay(1))
    }
    return this.labelsCache
  }

  getTrackDetailList(params: string): Observable<ITrackEvent | null> {
    return this.post<{ eventInfoList: ITrackEvent[] }>(EVENTS_LIST, {
      projectId: this.currentAppId,
      preciseEventName: [params]
    }).pipe(map(v => v?.eventInfoList?.[0]))
  }


  postTrackEvent(ev: TrackEventFormValue) {
    return this.post(UPDATE_TRACK_EVENT , {...ev, projectId: this.currentAppId})
  }

  updateTrackEventsStatus(eventInfo: { eventId: number, status: EventStatus }[]) {
    return this.post(SAVE_EVENT_STATUS, eventInfo.map(i => ({
      eventId: i.eventId,
      eventStatus: i.status,
      projectId: this.currentAppId
    })))
  }

  uploadImage(...files: (File | any)[]) {
    if (!files?.length) {
      return throwError('Files is Empty')
    }
    return forkJoin(files.map(file => {
      const formData = new FormData();
      formData.append('fileName', file);
      return this.post<string>(UPLOAD_IMAGE, formData).pipe(catchError(v => of('')))
    })).pipe(map(list => list.filter(i => i).join(',')));
  }
  uploadFile(files) {
    if (!files) {
      return throwError('Files is Empty')
    }
    const formData = new FormData();
    formData.append('file', files);
    formData.append('projectId', this.currentAppId + '');
    return this.post(UPLOAD_FILE, formData)
  }

  getEventTrendData(event: string) {
    return this.http.get<string>(EVENT_PV_TREND, {
      params: {
        projectId: '' + this.appId,
        event
      }
    }).pipe(map(v => {
      const data = JSON.parse(v) as { event_date: string, pv: string }[];
      const date = new Set();
      const pv = new Set();
      const list = data.map(i => {
        date.add(i.event_date)
        pv.add(+i.pv)
        return {event_date: i.event_date, value: +i.pv, dim: 'PV'}
      })
      const dataSource: DataSource = {
        timeWindow: 1000 * 3600 * 24,
        resolution: 1000 * 3600 * 24,
        columns: [
          {dataType: 'Date', name: 'event_date', alias: '时间', type: 'Axis', axis: 'x'},
          {
            dataType: 'Linear',
            name: 'value',
            alias: '次数',
            type: 'Axis',
            axis: 'y',
            labelFormat: v => formatNumber(+v)
          },
          {dataType: 'Category', name: 'dim', alias: '', type: 'Dimension', labelFormat: v => '次数'},
        ],
        data: list,
        columnValues: {
          event_date: Array.from(date),
          value: Array.from(pv),
          dim: ['PV']
        }
      }
      return dataSource;
    }));
  }


  getEventValidationList(deviceId: string, start: Date, end: Date = new Date()) {
    return this.post<{ maxTime: string, dataInfo: EventValidationInfo[] }>(VALIDATION_QUERY, {
      deviceId,
      scheme: this.currentApp.projectScheme,
      logStartTime: dateMoment(start).format('YYYY-MM-DD HH:mm:ss.SSS'),
      logEndTime: dateMoment(end).format('YYYY-MM-DD HH:mm:ss.SSS'),
    }).pipe(map(data => ({
      ...data,
      dataInfo: data.dataInfo.map(i => {
        try {
          // @ts-ignore;
          return {...i, label: JSON.parse(i.label)}
        } catch (e) {
          return {...i, label: []}
        }
      })
    })))
  }

  deleteEvent(eventId: number[]) {
    return this.post(DELETE_BUSINESS, {projectId: this.currentAppId, eventId})
  }

  getEventDetailById(eventId: number) {
    return this.post(EVENT_DETAIL_BY_ID, {projectId: this.currentAppId, eventId})
  }

  changeEventsBusiness(otherId: number[], addLabel: number[], deleteLabel: number[]) {
    return this.post(BATCH_RELATION_BUSINESS, {
      projectId: this.currentAppId, addLabel, deleteLabel, otherId,
      "otherType": "event" // -- 默认写死
    })
  }

  changeCombineEventsBusiness(otherId: number[], addLabel: number[], deleteLabel: number[]) {
    return this.post(BATCH_RELATION_BUSINESS, {
      projectId: this.currentAppId, addLabel, deleteLabel, otherId,
      "otherType": "union_event" // -- 默认写死
    })
  }

  postDeleteLabel(labelId: number[]) {
    return this.post(DELETE_LABEL, {projectId: this.currentAppId, labelId})
  }

  requestAfterInitial<T>(req: () => Observable<T>): Observable<T> {
    return this.initialComplete().pipe(mergeMap(v => req()))
  }

  getDeviceId() {
    return this.post<DeviceIdInfo>(DEVICE_ID, {reportId: this.k, scheme: this.currentApp.projectScheme})
  }

  getVariableList() {
    return this.post<VariableUpdateInfo[]>(VARIABLE_LIST, {projectId: this.currentAppId})
  }


  createVariable(params: VariableInfo) {
    return this.post(CREATE_VARIABLE, {
      ...params,
      projectId: this.currentAppId
    })
  }

  updateVariable(params: VariableUpdateInfo) {
    return this.post(UPDATE_VARIABLE, {
      ...params,
      projectId: this.currentAppId
    })
  }

  deleteVariable(variableId: number[]) {
    return this.post(DELETE_VARIABLE, {
      variableId,
      projectId: this.currentAppId
    })
  }

  get(params: Partial<TrackEventsSearchParam>) {
    return this.requestAfterInitial(() => this.post<{ eventInfoList: ITrackEvent[] }>(EVENTS_LIST, {
      ...params,
      projectId: this.currentAppId
    }))
  }

  getEventList(){
    return this.http.get<{ eventInfoList: ITrackEvent[] }>(EVENTS_LIST,{params:{projectId: this.currentAppId.toString(), eventFrom:[]}})
  }


  getPredefinedMetricList(flag: string, projectId: number) {
    let req: Observable<PredefinedMetricInfo[]>
    if (flag === 'metric') {
      req = this.http.post<PredefinedMetricInfo[]>(TABLE_FIELDS, {
        projectId,
        label: [],
        type: ["custom_metric", "ratio_metric"]
      })
    } else if (flag === 'dimension') {
      req = this.http.post<PredefinedMetricInfo[]>(TABLE_FIELDS, {projectId, label: [], type: ["original_column"]})
    } else {
      req = this.http.post<PredefinedMetricInfo[]>(TABLE_FIELDS, {projectId, label: [], type: ["lookup_column"]})
    }

    return req.pipe(map(i => i.filter(i => !i.deleted)))
  }

  createOrUpdateLabel(params: LabelParamsInfo) {
    return this.post(CREATE_UPDATE_LABEL, {...params, projectId: this.currentAppId, labelAttribute: 1})
  }

  getEventsCombine(){
    return this.http.get<EventsCombineInfo[]>(EVENTS_COMBINE_LIST,{params:{projectId: this.currentAppId.toString(), fetch_all:'1'}})
  }

  createOrUpdateEventsCombine(params){
     return params.id ? this.http.post(EVENTS_COMBINE_UPDATE,{...params}) : this.http.post(EVENTS_COMBINE_CREATE,{...params})
  }

  deleteEventCombine(filter_id:string){
    return this.http.get(EVENTS_COMBINE_DELETE,{params:{filter_id}})
  }

  getEventsCombineDetail(filter_id:string){
    return this.http.get<EventsCombineDetailInfo>(EVENTS_COMBINE_DETAIL,{params:{filter_id}})
  }

  downloadData2Excel(eventId:number[],){
    return this.http.post(DOWNLOAD_EXCEL,{projectId:this.currentAppId,eventId},{headers:{Expires:'0'}})
  }

  createEnum(createEnumParams:CreateEnumParams[]){
    return this.post(CREATE_ENUM,{enums:createEnumParams})
  }

  updateEnum(enumId:number,enumValue:string,enumDesc:string){
    return this.post(UPDATE_ENUM,{enums:[
      {
        projectId:this.currentAppId,
        enumId,
        enumValue,
        enumDesc
      }
    ]})
  }

  deleteEnum(variableId:number,enumId:number){
    return this.post(DELETE_ENUM_BY_ID,{enums:[
      {
        projectId:this.currentAppId,
        variableId,
        enumId,
      }
    ]})
  }

  getEnumsByVariableId(variableId:number){
    return this.post<any[]>(VARIABLE_ENUM_LIST,{enums:[
      {
        variableId
      }
    ]
    })
  }

  getEventVersionById(eventId:string | number){
    return this.post<TrackEventVersionInfo[]>(EVENT_VERSION_BY_ID,{projectId :this.currentAppId,eventId})
  }


  post<T>(url: string, body?: any | null, options?: {
    headers?: HttpHeaders | {
      [header: string]: string | string[];
    };
    observe?: 'body';
    params?: HttpParams | {
      [param: string]: string | string[];
    };
    reportProgress?: boolean;
    responseType?: 'json';
    withCredentials?: boolean;
  }): Observable<T> {
    return this.http.post(url, body, options).pipe(catchError(err => {
      return throwError(err?.body?.em || err)
    })) as Observable<T>;
  }

}
