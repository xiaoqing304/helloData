import { Injectable } from '@angular/core';
import {
  HttpClient,
  HttpErrorResponse,
  HttpHeaders,
  HttpParams
} from '@angular/common/http';
import { throwError, Observable } from 'rxjs';
import {catchError, map, tap} from 'rxjs/operators';
import {CommonService} from "./common.service";
import {TrackServerReqService} from "./track-server-req.service";
import {Calculation, CalculationInfo} from "../../interface/track-meta";

@Injectable({
  providedIn: 'root'
})
export class MetricService {
  constructor(
    private http: HttpClient,
    private tsr: TrackServerReqService,
    private commonService: CommonService
  ) {}

  private createMetricUrl = '/metric/create';
  private deleteMetricUrl = '/metric/delete';
  private updateMetricUrl = '/metric/update';
  private listMetricUrl = '/metric/list';
  private getMetricDetailUrl = '/metric/detail';
  private compositeListUrl = '/composite_metric/list';
  private createCompositeUrl = '/composite_metric/create';
  private delCompositeUrl = '/composite_metric/delete';
  private updateCompositeUrl = '/composite_metric/update';
  private getCompositeUrl = '/composite_metric/detail';
  private metricV2List = '/compute_metric/list';
  private metricV2Detail = '/compute_metric/detail';
  private metricV2Update = '/compute_metric/update';
  private metricV2Delete = '/compute_metric/delete';
  private metricV2Create = '/compute_metric/create';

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

  createCompositeMetric(queryParams) {
    const options = {
      headers: this.headers
    };
    return this.http
      .post(this.createCompositeUrl, JSON.stringify(queryParams), options)
      .pipe(
        tap(() => {
          this.commonService.clearDimensionCache(queryParams.table)
        }),
        catchError(this.handleError)
      );
  }
  updateCompositeMetric(queryParams) {
    const options = {
      headers: this.headers
    };
    return this.http.post(this.updateCompositeUrl, JSON.stringify(queryParams), options)
  }
  getCompositeMetric(metricId) {
    const options = {
      headers: this.headers
    };
    return this.http.get(this.getCompositeUrl, {...options, params: {metric_id: metricId}})
  }
  delCompositeMetric(metricId) {
    const options = {
      headers: this.headers
    };
    return this.http.get(this.delCompositeUrl, {...options, params: {metric_id: metricId}})
  }
  getCompositeMetricList(fetchAll: 1 | 0 = 1) {
    const options = {
      headers: this.headers
    };
    return this.http.get<any[]>(this.compositeListUrl, {...options, params: {fetch_all: String(fetchAll)}})
  }

  createMetric(queryParams) {
    queryParams.display_param = JSON.stringify(queryParams.display_param || {})
    const options = {
      headers: this.headers
    };
    return this.http
      .post(this.createMetricUrl, JSON.stringify(queryParams), options)
      .pipe(
        tap(() => {
          this.commonService.clearDimensionCache(queryParams.table.id)
        }),
        catchError(this.handleError)
      );
  }
  deleteMetric(queryParams) {
    const options = {
      params: new HttpParams({ fromObject: queryParams })
    };
    return this.http
      .get(this.deleteMetricUrl, options)
      .pipe(
        tap(() => {
          this.commonService.clearDimensionCache()
        }),
        catchError(this.handleError)
      );
  }
  updateMetric(queryParams) {
    queryParams.display_param = JSON.stringify(queryParams.display_param || {})
    const options = {
      headers: this.headers
    };
    return this.http
      .post(this.updateMetricUrl, JSON.stringify(queryParams), options)
      .pipe(catchError(this.handleError));
  }

  listMetrics(queryParams) {
    const options = {
      headers: this.headers,
      params: new HttpParams({ fromObject: queryParams })
    };
    return this.http
      .get(this.listMetricUrl, options)
      .pipe(catchError(this.handleError));
  }

  getMetricDetail(queryParams) {
    const options = {
      params: new HttpParams({ fromObject: queryParams })
    };
    return this.http
      .get(this.getMetricDetailUrl, options)
      .pipe(map((v: any) => {
        try {
          return {...v, display_param: JSON.parse(v.display_param || '{}')}
        } catch (e) {
          return {...v, display_param: {}}
        }
      }), catchError(this.handleError));
  }


  getMetricListV2(all: 0 | 1 = 1): Observable<CalculationInfo[]> {
    return this.http.get<CalculationInfo[]>(this.metricV2List, {params: {project_id: String(this.tsr.appId), fetch_all: String(all)}})
  }

  getMetricV2Detail(id: number) {
    return this.http.get(this.metricV2Detail, {params: {metric_id: String(id)}})
      .pipe(map((v: any) => {
        try {
          return {...v, display_param: JSON.parse(v.display_param || '{}')}
        } catch (e) {
          return {...v, display_param: {}}
        }
      }));
  }

  createMetricV2(metric: Partial<Calculation>) {
    return this.http.post(this.metricV2Create, fixMetricParam(metric))
  }

  updateMetricV2(metric: Partial<Calculation>) {
    return this.http.post(this.metricV2Update, fixMetricParam(metric))
  }

  deleteMetricV2(id: number) {
    return this.http.get(this.metricV2Delete, {params: {metric_id: String(id)}})
  }
}

function fixMetricParam(params: any) {
  return {...params, display_param: JSON.stringify(params?.display_param || {})}
}
