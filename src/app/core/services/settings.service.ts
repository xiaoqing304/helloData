import {Injectable} from '@angular/core';
import {HttpClient} from "@angular/common/http";
import {formatNumber} from "../../shared/utils/unit";
import {catchError, map, mergeMap, shareReplay, tap} from "rxjs/operators";
import {ajax} from "rxjs/ajax";
import * as moment from "moment";
import {decodeBase64, getCookie, setCookie, toBase64} from "../../shared/utils/cookie";
import {UserCustomSetting, UserInfo, ViewShortName} from "../../interface/base";
import {Observable, of} from "rxjs";
import {TrackServerReqService} from "./track-server-req.service";
import {environment} from "../../../environments/environment";
import {ERROR_SILENT} from "../api";

// https://staging-thor.p1staff.com/actuator/prometheus
const GLOBAL_STATE_URL =  environment.BE_URL + '/javapoints/thor' + '/actuator/prometheus';

export interface GlobalStateItem {
  key: string;
  name: string;
  value: string;
}

@Injectable({
  providedIn: 'root'
})
export class SettingsService {

  private userCache$: Observable<UserInfo>;
  private getUsernameUrl = '/user/info';
  private setDefaultURL = '/user/set_default';
  private shareDetailUrl = '/explorer/share/detail';
  private formValueCache: { [k: string]: Observable<any> } = {}
  private defaultTable = 10;
  private allowCrowdTables = [10];
  private disabledRoutes = {
    // momo: [
    //   '/crowd',
    //   '/analysis/explore/ab',
    //   '/analysis/alarm/list'
    // ],
  }
  userInfo: UserInfo;

  constructor(
    private http: HttpClient,
    private trackServerReqService: TrackServerReqService
  ) {
    this.getInitialUserInfo()
  }

  get corp() {
    return this.getCfg('curCorp') || this.userInfo?.corp;
  }

  get isTanTan() {
    return this.corp === 'tantan';
  }

  get tryClickhouse(): boolean {
    return this.isTanTan && !this.getCfg('disClickhouse')
  };

  get local() {
    return this.getCfg('local')
  }

  get compareTimeOptions(): string[] {
    return this.getCfg('compareTimeOpts') || []
  }

  get xAxisTimeBase() {
    return this.getCfg('xAxisTimeBase') || 'start';
  }

  get showChainRatio() {
    return this.getCfg('showChainRatio');
  }

  get showLabel(){
    return !!getCookie('showLabel') || this.getCfg('showLabel');
  }


  allowCrowd(tableId): boolean {
    return this.allowCrowdTables.includes(+tableId)
  }

  getCfg<T extends keyof UserCustomSetting>(key: T): UserCustomSetting[T] | null {
    return this.userInfo?.ext_info?.[key];
  }

  getDefaultTableId(): number | null {
    return this.trackServerReqService.currentApp.factTableId || this.defaultTable;
  }

  isDisabledRoute(path: string): boolean {
    if (!path) {
      return false;
    }
    const routes = this.disabledRoutes[this.corp] || [];
    return routes.some(i => path.startsWith(i))
  }

  getUserInfo() {
    if (!this.userCache$) {
      this.userCache$ = this.trackServerReqService.initialComplete()
        .pipe(mergeMap(v => this.http.get<{ corp: string; name: string; username: string, maintainer: boolean, ext_info: string }>(this.getUsernameUrl, {headers: {ERROR_SILENT}})))
        .pipe(
          tap(v => this.updateUserCookie(v)),
          map(v => this.parseUserInfo(v)),
          tap((v: UserInfo) => this.userInfo = v),
          shareReplay(1))
    }
    return this.userCache$;
  }

  getGlobalState() {
    return ajax({url: GLOBAL_STATE_URL, responseType: 'text'}).pipe(map(v => parseData(v.response)))
  }


  updateCustomSetting(data: UserCustomSetting): Observable<UserCustomSetting>;
  updateCustomSetting(data: keyof UserCustomSetting, value: any): Observable<UserCustomSetting>;
  updateCustomSetting(data: UserCustomSetting | keyof UserCustomSetting, value?: any): Observable<UserCustomSetting> {
    let ext_info = '';
    if (arguments.length === 2 && typeof data === 'string') {
      ext_info = JSON.stringify({...this.userInfo.ext_info, [data]: value})
    } else {
      ext_info = JSON.stringify(data)
    }
    return this.http.post(this.setDefaultURL, {ext_info})
      .pipe(mergeMap(v => {
        this.userCache$ = null;
        return this.getUserInfo().pipe(map(v => v.ext_info))
      }));
  }

  getDefaultFormValue(viewType: string, tableId: number) {
    const path = `${ViewShortName[viewType]}_${tableId}`;
    if (!this.formValueCache[path]) {
      this.formValueCache[path] = this.http.get<{ detail: string }>(this.shareDetailUrl, {params: {short_url: path}})
        .pipe(
          map(i => JSON.parse(i.detail)),
          catchError(v => of(null)),
          shareReplay(1)
        )
    }
    return this.formValueCache[path];
  }

  private parseUserInfo(v) {
    let ext_info = {};
    try {
      ext_info = JSON.parse(v.ext_info) || {};
    } catch (e) {
    }
    return {
      ...v,
      ext_info
    } as UserInfo;
  }

  private getInitialUserInfo() {
    try {
      const cookie = getCookie('hdu')
      if (cookie) {
        const v = decodeBase64(cookie);
        this.userInfo = this.parseUserInfo(v);
      }
    } catch (e) {
      console.error(e)
    }
  }

  private updateUserCookie(data): void {
    try {
      localStorage.setItem('webauth_user', data.username)
      // todo 优化
      // setCookie('hdu', toBase64(data))
    } catch (e) {
      console.error(e)
    }
  }
}

function parseData(data: string) {
  const rows = data.split('\n');
  const res: GlobalStateItem[] = [];
  let curKey: GlobalStateItem;
  while (rows.length) {
    const line = rows.shift();
    if (line.includes('# TYPE')) {
      continue;
    }
    const matched = line.match(/# HELP (\w+)\s?(.*)/)
    if (matched) {
      let [_, key, name] = matched;
      if (key) {
        curKey = {key, name: name || key, value: ''};
        res.push(curKey)
      }
    } else if (curKey && line.includes(curKey.key)) {
      curKey.value += (curKey.value ? '\n' : '') + line.replace(curKey.key, '').trim()
        .split(' ').map(i => {
          const tMatch = i.match(/table="(\S+?)"/);
          if (tMatch) {
            return tMatch[1]
          }
          if (curKey.key === 'thor_high_watermark_seconds' && isFinite(+i)) {
            console.log(eval(i));
            return moment(eval(i) * 1000).format('YYYY-MM-DD HH:mm:ss')
          }
          return isFinite(+i) ? formatNumber(+i) : i
        }).join(' ');
    }
  }
  return res;
}
