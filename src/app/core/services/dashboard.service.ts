import {Injectable} from '@angular/core';
import {HttpClient, HttpErrorResponse, HttpHeaders, HttpParams} from '@angular/common/http';
import {forkJoin, Observable, throwError} from 'rxjs';
import {catchError, map, mergeMap} from 'rxjs/operators';
import {DashboardChart, DashboardDetail, DashboardInfo} from "../../interface/dashboard";
import {ViewStyle} from "../../interface/base";
import {CommonService} from "./common.service";
import {getChartId} from "../../shared/utils/generator";
import {getCookie} from "../../shared/utils/cookie";
import {DashboardPermission, StaffPermission} from "../../shared/form-modal/modals/dashboard-form/type";
import {TrackServerReqService} from "./track-server-req.service";
import {ERROR_SILENT} from "../api";
import {DeviceService} from "./device.service";

const CACHE_SIZE = 1;

@Injectable({
  providedIn: 'root'
})

export class DashboardService {
  isMobileView = this.deviceService.isMobile;

  constructor(
    private http: HttpClient,
    private deviceService: DeviceService,
    private tsr: TrackServerReqService,
    private commonService: CommonService
  ) {
  }

  /** Dashboard detail */
  private refreshChartUrl = '/dashboard/chart_refresh';

  /** 正式环境 */
  private deletedDashboardUrl = '/dashboard/delete_dashboard';
  private renameDashboardUrl = '/dashboard/rename_dashboard';
  private reorderDashboardUrl = '/dashboard/reorder_dashboard';
  private createdDashboardUrl = '/dashboard/create';
  private getDashboardDetailUrl = '/dashboard/charts';
  private getDashboardListUrl = '/dashboard/list';
  private createChartUrl = '/dashboard/add_chart';
  private updatedChartUrl = '/dashboard/update_chart';
  private deletedChartUrl = '/dashboard/delete_chart';
  /** 获取单个chart的信息 */
  private getChartInfoUrl = '/dashboard/chart';
  private permissionUrl = '/dashboard/admission';
  /** Dashboard List Cache */

  headers = new HttpHeaders({
    'Content-Type':
      'application/json;application/x-www-form-urlencodeed; charset=utf-8'
  });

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

  /** 获取 Charts 列表数据 */
  public getDashboardDetail(queryParams: { dashboard_id: string }, silent?: boolean) {
    const options = {
      headers: silent ? {ERROR_SILENT} : {},
      params: new HttpParams({fromObject: queryParams})
    };
    return this.http.get<DashboardDetail>(this.getDashboardDetailUrl, options)
      .pipe(map(v => {
        const data = this.isMobileView ?
          {
            ...v,
            charts: v.charts.map(i => ({
              ...i,
              chart_size: this.getChartViewType(i) === ViewStyle.number ? 12 : 24
            } as DashboardChart))
          }
          : v
        try {
          // @ts-ignore
          data.dashboard.extInfo = JSON.parse(data.dashboard.ext_info) || {};
        } catch (e) {
          console.warn(e);
        }
        return data
      }));
  }

  getChartViewType(chart: DashboardChart): ViewStyle {
    try {
      return JSON.parse(chart.query_info).view as ViewStyle
    } catch (e) {
      return ViewStyle.time;
    }
  }

  public refreshChart(queryParams) {
    console.log(queryParams);
    const options = {
      params: new HttpParams({fromObject: queryParams})
    };
    return this.http.get(this.refreshChartUrl, options).pipe(catchError(this.handleError));
  }


  public getChartInfo(dashboardId: string, chartId: string) {
    const options = {
      headers: this.headers,
      params: {dashboard_id: dashboardId, chart_id: chartId},
    };
    return this.http.get<DashboardChart>(this.getChartInfoUrl, options).pipe(catchError(this.handleError));
  }

  public listDashboard(queryParams: any, silent?: boolean): Observable<DashboardInfo[]> {
    const options = {
      headers: silent ? {ERROR_SILENT} : {},
      params: new HttpParams({fromObject: {...queryParams, project_id: this.tsr.appId}})
    };
    return this.http.get<DashboardInfo[]>(this.getDashboardListUrl, options).pipe(catchError(this.handleError));
  }

  public createDashboard(queryParams) {
    const options = {
      headers: this.headers
    };
    return this.http.post(this.createdDashboardUrl, JSON.stringify(queryParams), options)
      .pipe(catchError(this.handleError));
  }


  public addChart(queryParams) {
    const options = {
      headers: this.headers,
    };
    return this.http.post(this.createChartUrl, JSON.stringify(queryParams), options)
      .pipe(catchError(this.handleError));
  }

  public updatedChart(queryParams) {
    const options = {
      headers: this.headers,
    };
    return this.http.post(this.updatedChartUrl, JSON.stringify(queryParams), options)
      .pipe(catchError(this.handleError));
  }

  public deletedChart(dashboardId: string, chartID: string) {
    const options = {
      headers: this.headers,
      params: {dashboard_id: dashboardId, chart_id: chartID},
    };
    return this.http.post(this.deletedChartUrl, {}, options).pipe(catchError(this.handleError));
  }

  public deletedDashboard(dashboardId: string) {
    const options = {
      headers: this.headers,
      params: {dashboard_id: dashboardId}
    };
    return this.http.post(this.deletedDashboardUrl, {}, options).pipe(catchError(this.handleError));
  }

  public renameDashboard(dashboardId: string, dashboardName: string) {
    const options = {
      headers: this.headers,
      params: {dashboard_id: dashboardId, dashboard_name: dashboardName}
    };
    return this.http.post(this.renameDashboardUrl, {}, options).pipe(catchError(this.handleError));
  }

  /** 调整Dashboard排序, 按照新layout_order排序 */
  public reorderDashboard(charts: DashboardChart[]) {
    charts.forEach((item, i) => item.layout_order = i)
    return this.http.post(this.reorderDashboardUrl, charts);
  }

  hasSplitDimsViewType(view: ViewStyle) {
    return [ViewStyle.time, ViewStyle.table, ViewStyle.bar, ViewStyle.pie].includes(view)
  }

  newDashboard(name: string, opt?: any): Observable<string> {
    return this.listDashboard({fetch_all: 0})
      .pipe(mergeMap(v => {
        const dashboardId = this.createDashboardId(v);
        return this.createDashboard([{name: name, dashboard_id: dashboardId, ...opt}])
          .pipe(map(v => dashboardId))
      }))
  }

  createDashboardId(list: DashboardInfo[]) {
    const ids = list.map(i => i.dashboard_id);
    const newId = (idx: number) => this.tsr.currentApp.projectScheme + '-' + this.commonService.username + '-' + idx;
    let count = list.length;
    while (ids.includes(newId(count))) {
      count++
    }
    return newId(count);
  }

  copyDashboard(name: string, charts: DashboardChart[], opt?: any): Observable<string> {
    return this.newDashboard(name, opt)
      .pipe(mergeMap(dashboardId => {
        return forkJoin(
          charts.map(xx => this.addChart(this.copyChartParam(dashboardId, xx)))
        ).pipe(map(v => dashboardId))
      }))
  }

  copyChartParam(dashboardId, chart) {
    return {
      title: chart['title'],
      view: chart['query_params']['view'],
      status: 1,
      dashboard_id: dashboardId,
      chart_id: getChartId(this.commonService.username),
      chart_size: chart['chart_size'],
      query_params: chart['query_params'],
      query_info: chart['query_info'],
      create_time: Date.now(),
      update_time: Date.now()
    };
  }

  getDashboardPermissions(id: string, silent?: boolean) {
    return this.http.get<{ default_priv_type: DashboardPermission, items: StaffPermission[] }>(this.permissionUrl,
      {
        headers: silent ? {ERROR_SILENT} : {},
        params: {dashboard_id: id}
      }).pipe(map(v => {
        return {
          default_priv_type: v?.default_priv_type,
          items: v?.items.map(i => ({...i, expire_time: i.expire_time && new Date(i.expire_time)}))
        }
      }))
  }

  setDashboardPermission(dashboard_id: string, permissions: StaffPermission[], defaultType: DashboardPermission) {
    return this.http.post(
      this.permissionUrl,
      permissions.map(i => ({
        ...i,
        expire_time: i.expire_time ? i.expire_time.getTime() : (Date.now() + 1000 * 3600 * 24 * 365 * 50)
      })),
      {
        params: {dashboard_id, default_priv_type: String(defaultType)}
      })
  }
}


