import {Injectable, OnDestroy} from '@angular/core';
import {HttpClient, HttpErrorResponse, HttpHeaders} from '@angular/common/http';
import {Observable, of, Subject, throwError} from 'rxjs';
import {catchError, map, mergeMap, shareReplay, tap, timeout} from 'rxjs/operators';
import {Dataset, UserCustomSetting, TableField, TableFieldCandidate, UserInfo} from "../../interface/base";
import {sortByKey} from "../../shared/utils/matchSort";
import {getCookie} from "../../shared/utils/cookie";
import {SettingsService} from "./settings.service";
import {CROWDS_LIST, ERROR_SILENT, TABLE_FIELDS, TABLE_PARAMS} from "../api";
import {TrackServerReqService} from "./track-server-req.service";
import {CrowdListDataItem} from "../../interface/crowd";
import {MemberStaff, SearchStaff} from "../../shared/form-modal/modals/dashboard-form/type";

const CACHE_SIZE = 1;
const ALARM_USERS_PATH = '/hellodata/users';

@Injectable({
  providedIn: 'root'
})
export class CommonService implements OnDestroy {
  constructor(
    private http: HttpClient,
    private tsr: TrackServerReqService,
    private settingsService: SettingsService
  ) {
    window.addEventListener('storage', this.listenStorageChange);
    if (this.settingsService.userInfo) {
      this.setUserInfo(this.settingsService.userInfo)
    }
  }

  /** common url */
  private setDefaultURL = '/user/set_default';
  // private getUsernameUrl = '/webauth_user';
  private postLogAccessPageUrl = '/log_access_page';
  private getDatasetUrl = '/table/tables';
  private getDimensionUrl = '/table/table_fields';
  private getCandidateUrl = '/table/fields_prompt';
  private getColumnUrl = '/table/column/get';
  private createColumnUrl = '/table/derived_column/create';
  private createOriginalColumnsUrl = '/table/original_column/create'
  private createLookupColumnUrl = '/table/lookup_column/create'
  private testRunUrl = '/table/derived_column/test_run';
  private createCKUrl = '/table/derived_column/get_ck_expression';
  private updateColumnUrl = '/table/column/update';
  private deleteColumnUrl = '/table/derived_column/delete';
  private nonEmptyColumnUrl = '/table/non_empty_column_prompt';
  private fieldsValuesUrl = this.getCandidateUrl;
  private changeUserDefaultURL = '/user/set_default_dashboard'
  private fieldsRefreshUrl = '/table/refresh_fields_prompt'
  private departmentUrl = '/department_tree'
  private departmnetMemberUrl = '/department_member'

  private usernameCache$: Observable<any>;
  private datasetCache$: Observable<Dataset[]>;
  private dimensionCache$: { [key: string]: Observable<TableField[]> } = {};
  private dimensionColumnsOnlyCache$: { [key: string]: Observable<TableField[]> } = {};
  private candidateCache$: { [Key: string]: Observable<TableFieldCandidate[]> } = {};
  private fieldValuesCache$: { [k: string]: Observable<any> } = {};

  private maintainer: boolean;
  headers = new HttpHeaders({
    'Content-Type': 'application/json;application/x-www-form-urlencodeed; charset=utf-8',
    ERROR_SILENT
  });
  ldapName: string;
  username: string;
  usernameZh: string;
  userImgBase64: string;
  usernameClassName = 'username-background-' + Math.random().toString(32).slice(2, 6)
  usernameOverClassName = 'username-over-' + Math.random().toString(32).slice(2, 6)
  noEmptyColumnMap: { [tableId: string]: { [k: string]: string[] } } = {};
  noEmptyReqObser: { [tableId: string]: Observable<any> } = {};
  noEmptyEventColumnName: { [tableId: string]: string } = {};
  userStyleSetting: UserCustomSetting;

  ngOnDestroy(): void {
    window.removeEventListener('storage', this.listenStorageChange)
  }

  private cacheKey = 'DIM_CACHE';
  cacheUpdate$ = new Subject()
  listenStorageChange = (ev) => {
    if (ev.key === this.cacheKey) {
      try {
        const id = JSON.parse(ev.newValue).id
        if (id) {
          this.dimensionCache$[id] = null
        } else {
          this.dimensionCache$ = {}
        }
        this.cacheUpdate$.next(id)
      } catch (e) {
        console.error(e)
      }
    }
  }

  get maintainers() {
    return this.tsr.maintainers;
  }


  isSuperman(username?: string): boolean {
    if (username) {
      return this.maintainers.some(i => i.ldap_name === username || i.sso_account === username);
    } else {
      return this.settingsService.userInfo?.maintainer;
    }
  }

  hasUserInfo(): Observable<boolean> {
    if (this.settingsService.userInfo) {
      return of(!!this.settingsService.userInfo);
    }
    return this.getUserInfoCache().pipe(map(v => !!v))
  }

  changeCacheStorage(id?: string | number) {
    localStorage.setItem(this.cacheKey, JSON.stringify({id, t: Date.now()}))
  }

  handleError(error: HttpErrorResponse) {
    if (error.error instanceof ErrorEvent) {
      // A client-side or network error occurred. Handle it accordingly.
      console.error('An error occurred:', error.error.message);
    } else {
      // The backend returned an unsuccessful response code.
      // The response body may contain clues as to what went wrong,
      console.error(
        `Backend returned code ${error.status}, ` + `body was: ${error.error}`
      );
    }
    // return an observable with a user-facing error message
    return throwError('Something bad happened; please try again later.');
  }

  /** 收集用户访问页面信息 */
  postLogAccessPage(queryParams) {
    const options = {headers: this.headers};
    return this.http.post(this.postLogAccessPageUrl, JSON.stringify(queryParams), options).pipe(catchError(this.handleError));
  }

  /** 获取用户名 */
  getUserInfoCache(): Observable<UserInfo> {
    return this.settingsService.getUserInfo().pipe(tap(v => this.setUserInfo(v)))
  }

  get corp(): string {
    return this.settingsService.corp;
  }

  setUserInfo(v: UserInfo) {
    this.ldapName = v.ldap_name || v.username;
    this.username = v.username;
    this.usernameZh = v.name || v.username;
    this.userImgBase64 = this.createImg('base64') as string;
    this.setUserBackgroundStyle();
    this.maintainer = !!v.maintainer;
    this.userStyleSetting = v.ext_info;
  }

  getUsers(keywords: string) {
    return this.http.get<{ users: SearchStaff[] }>(ALARM_USERS_PATH, {params: {keywords}});
  }

  private userCache: {[ldapName: string]: Observable<SearchStaff>} = {};
  getUserDetail(key: string) {
    if (!this.userCache[key]) {
      this.userCache[key] = this.getUsers(key).pipe(map(i =>
        i.users.find(ii => ii.ldap_name === key || ii.name === key)), shareReplay(1))
    }
    return this.userCache[key]
  }

  setUserBackgroundStyle() {
    const style = document.createElement('style');
    style.innerText = `
      .${this.usernameClassName} {
        background: ${this.userImgBase64};
      }
      .${this.usernameOverClassName} {
        position: relative;
      }
      .${this.usernameOverClassName}:after {
        content: '';
        position: absolute;
        left: 0;
        top: 0;
        width: 100%;
        height: 100%;
        background: ${this.userImgBase64};
        opacity: .8;
        pointer-events: none;
      }
    `
    document.head.appendChild(style)
  }

  createImg(type: 'canvas'): { image: HTMLCanvasElement, repeat: string };
  createImg(type: 'base64'): string;
  createImg(type: 'base64' | 'canvas') {
    const cvs = document.createElement('canvas');
    const ctx = cvs.getContext('2d');
    const name = this.username;
    const angle = Math.PI / 6;
    ctx.font = 'bold 30px Microsoft YaHei';
    const textWidth = ctx.measureText(name).width;
    if (type === 'base64') {
      cvs.width = textWidth / Math.cos(angle) + 40;
      cvs.height = textWidth * Math.sin(angle) + 60;
      ctx.scale(.5, .5);
    } else {
      cvs.width = textWidth / Math.cos(angle) + 140;
      cvs.height = textWidth * Math.sin(angle) + 140;
    }
    ctx.translate(0, textWidth * Math.sin(angle));
    ctx.rotate(-angle);
    ctx.fillStyle = '#f6f7f8';
    ctx.textBaseline = 'top';
    ctx.font = `bold ${type === 'base64' ? 22 : 30}px Microsoft YaHei`;
    ctx.fillText(name, 0, 0);
    return type === 'canvas' ? {image: cvs, repeat: 'repeat'} : `url(${cvs.toDataURL()})`;
  }

  getNonEmptyInfo(id: string) {
    if (!this.noEmptyColumnMap[id]) {
      if (!this.noEmptyReqObser[id]) {
        this.noEmptyReqObser[id] = this.http.get<{
          parameter_map: { event_id: string, values: string[] }[], event_column: string
        }>(this.nonEmptyColumnUrl, {params: {table_id: id}})
          .pipe(map((response) => {
            const {event_column, parameter_map: v} = response;
            const res = {};
            v.forEach(i => {
              res[i.event_id] = i.values
            })
            this.noEmptyEventColumnName[id] = event_column;
            return this.noEmptyColumnMap[id] = res;
          }))
          .pipe(shareReplay(1));
      }
      return this.noEmptyReqObser[id]
    } else {
      return of(this.noEmptyColumnMap[id])
    }
  }

  /** 获取dataset列表数据 */
  public getDatasetCache(all?: boolean) {
    if (!this.datasetCache$) {
      // this.postLogAccessPage({
      //   table_id: 1,
      //   page: '/thor'
      // }).subscribe();
      this.datasetCache$ = this.http.get<Dataset[]>(this.getDatasetUrl).pipe(
        shareReplay(CACHE_SIZE),
      );
    }
    return this.datasetCache$.pipe(map(v => all ? v : v.filter(i => i.type === '行为表')));
  }

  clearDatasetCache() {
    this.datasetCache$ = null;
  }

  /** 获取dataset dimension */
  public getDimensionCache(params: { table_id: string, columns_only?: string, main_columns_only?: string }) {
    if (!this.dimensionCache$[params.table_id]) {
      this.dimensionCache$[params.table_id] = this.http.get<{ table_fields: TableField[] }>(this.getDimensionUrl, {
        params,
      }).pipe(
        map(x => {
          const res: TableField[] = [];
          x.table_fields.forEach(y => {
            const item = {...y, name: y.alias, identifier: y.id, type: y.field_type}
            res.push(item)
          });
          return sortByKey(res, 'category_order');
        }),
        shareReplay(CACHE_SIZE));
    }
    return this.dimensionCache$[params.table_id];
  }

  getTableFields(projectId: number, label: string[], type: string[], eventName: string[] = []) {
    return this.http.post<TableField[]>(TABLE_FIELDS, {projectId, label, type, eventName})
  }

  getTableParams(projectId: number, eventName: string[]) {
    return this.http.post<any[]>(TABLE_PARAMS, {projectId, eventName});
  }

  getCrowdList(projectId: number) {
    return this.http.get<CrowdListDataItem[]>(CROWDS_LIST, {params: {projectId: '' + projectId}})
      .pipe(map(i => i.map(ii => ({...ii, alias: ii.name, category_type: -9999, field_type: 'crowd', type: 'crowd'}))));
  }


  /** 获取dimension对应候选值 */
  public getCandidateCache(params: { table_id: string, original_column_id?: string, original_column_name?: string }) {
    if (!this.candidateCache$[params.table_id]) {
      this.candidateCache$[params.table_id] = this.http.get<TableFieldCandidate[]>(this.getCandidateUrl, {params})
        .pipe(shareReplay(CACHE_SIZE));
    }
    return this.candidateCache$[params.table_id];
  }

  public clearDimensionCache(tableId?: string | number) {
    if (tableId) {
      this.dimensionCache$[tableId] = null
    } else {
      this.dimensionCache$ = {}
    }
    this.changeCacheStorage(tableId)
  }

  public clearCandidateCache(tableId?: string) {
    if (tableId) {
      this.candidateCache$[tableId] = null
    } else {
      this.candidateCache$ = {}
    }
  }

  public clearCache() {
    this.clearDatasetCache();
    this.clearDimensionCache()
    this.clearCandidateCache()
  }

  public getSourceTableFields(tableId) {
    return this.http.get<{ table_fields: any[] }>(this.getDimensionUrl, {
      params: {table_id: String(tableId), columns_only: '1'}
    }).pipe(map(i => i.table_fields))
  }

  public getColumnInfo(column_id) {
    return this.http.get(this.getColumnUrl, {
      params: {column_id}
    })
  }

  public createDerivedColumn(params) {
    return this.http.post(this.createColumnUrl, params)
      .pipe(tap(() => this.clearDimensionCache()))
  }

  public testRunExpression(params: { expression?: string, ck_expression?: string, data_type: string, table_id: number }) {
    return this.http.post(this.testRunUrl, params);
  }

  public createCkExpression(params: { expression: string, data_type: string, table_id: number }) {
    return this.http.post(this.createCKUrl, params)
  }

  public deleteDerivedColumn(column_id) {
    return this.http.post(this.deleteColumnUrl + '?column_id=' + column_id, null)
      .pipe(tap(() => this.clearDimensionCache()))
  }

  public updateColumn(params) {
    return this.http.post(this.updateColumnUrl, params).pipe(tap(() => this.clearDimensionCache(params.table_id)));
  }

  getFieldValueCache(tableId: number, columnId: number): Observable<{ value: string, desc: string }[]> {
    if (!this.fieldValuesCache$[columnId]) {
      this.fieldValuesCache$[columnId] = this.getFieldValues(tableId, columnId, true).pipe(shareReplay(1));
    }
    return this.fieldValuesCache$[columnId]
  }

  getFieldValues(tableId: number, columnId: number, silent?: boolean): Observable<{ value: string, desc: string }[]> {
    return this.http.get(this.fieldsValuesUrl, {
      params: {table_id: String(tableId), column_id: String(columnId)},
      headers: silent ? {ERROR_SILENT} : {}
    }).pipe(map(i => i[0] ? i[0].values.map((v, idx) => {
      return {
        value: v,
        desc: i[0].descriptions?.[idx] || ''
      }
    }) : []))
  }

  delFieldValue(columnId: number, value: string) {
    this.fieldValuesCache$[columnId] = null
    return this.http.delete(this.fieldsValuesUrl, {
      params: {column_id: String(columnId), column_value: value}
    })
  }

  refreshFieldValue(params: {table_id: number, column_id: number}) {
    return this.http.get(this.fieldsRefreshUrl, {
      params: {
        "column_id": String(params.column_id),
        "table_id": String(params.table_id)
      }
    })
  }

  addFieldValue(params: { id: number, value: string, desc: string }) {
    this.fieldValuesCache$[params.id] = null
    return this.http.put(this.fieldsValuesUrl, {
      "column_id": params.id,
      "column_value": params.value,
      "readable_value": params.desc
    })
  }

  updateFieldValue(params: { id: number, value: string, desc: string }) {
    this.fieldValuesCache$[params.id] = null
    return this.http.post(this.fieldsValuesUrl, {
      "column_id": params.id,
      "column_value": params.value,
      "readable_value": params.desc
    })
  }

  updateCustomSetting(data: UserCustomSetting | string, value?: any) {
    let ext_info = '';
    if (!!value && typeof data === 'string') {
      ext_info = JSON.stringify({...this.userStyleSetting, [data]: value})
    } else {
      ext_info = JSON.stringify(data)
    }
    return this.http.post(this.setDefaultURL, {ext_info})
      .pipe(mergeMap(v => {
        this.usernameCache$ = null;
        return this.getUserInfoCache()
      }));
  }

  departCache: Observable<{ tree: Department, location: string[] }>;
  getDepartmentTree() {
    if (!this.departCache) {
      this.departCache = this.http.get<{ tree: Department, location: string[] }>(this.departmentUrl).pipe(shareReplay(1))
    }
    return this.departCache;
  }

  getStaffs(id) {
    if (!id) {
      return of([] as MemberStaff[])
    }
    return this.http.get<MemberStaff[]>(this.departmnetMemberUrl, {params: {department_id: id}})
  }

  createOriginalColumn(params){
    return this.http.post(this.createOriginalColumnsUrl,params)
     .pipe(tap(()=>this.clearDimensionCache()))
  }

  createLookupColumn(params){
    return this.http.post(this.createLookupColumnUrl,params)
     .pipe(tap(()=>this.clearDimensionCache()))
  }
}

interface Department {
  name: string;
  id: string;
  children: Department[]
  [k: string]: any
}
