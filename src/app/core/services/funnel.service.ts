import { Injectable } from '@angular/core';
import {
  HttpClient,
  HttpErrorResponse,
  HttpHeaders,
  HttpParams
} from '@angular/common/http';
import {throwError, Observable, forkJoin} from 'rxjs';
import { catchError, tap } from 'rxjs/operators';
import { colors } from 'src/app/shared/utils/color';
import {CommonService} from "./common.service";

@Injectable({
  providedIn: 'root'
})
export class FunnelService {
  constructor(
    private http: HttpClient,
    private commonService: CommonService
  ) {}

  private queryInfo: {[id: string]: any} = {}
  private createFunnelUrl = '/funnel/create';
  private deleteFunnelUrl = '/funnel/delete';
  private updateFunnellUrl = '/funnel/update';
  private listFunnelUrl = '/funnel/list';
  private getFunnelDetailUrl = '/funnel/detail';
  private queryViewUrl = '/funnel/query_view';
  private getViewDataUrl = '/funnel/get_view_data';
  private cancelUrl = '/funnel/cancel_view';

  fetchingFunnels: Array<string | number> = []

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

  getFunnelSeries(data) {
    const chartList = [];
    data['result'].map(x => {
      chartList.push([x['step_title'], x['value']]);
    });
    return [
      {
        type: 'funnel',
        name: 'funnel',
        data: chartList
      }
    ];
  }
  getBarSeries(data) {
    const chartList = [];
    const stepList = [];
    data['result'].map(x => {
      chartList.push(x['value']);
      stepList.push(x['step_title']);
    });
    return {
      series: [
        {
          type: 'bar',
          name: '',
          data: chartList
        }
      ],
      categories: stepList
    };
  }
  getLineSeries(data) {
    const stepList = [];
    const chartList = [];
    data['result'].map(v => {
      stepList.push(v['values']);
    });

    const step = data['total_steps'];
    const i = 0;
    chartList.push({
      /** 线条颜色 */
      color: colors[i],
      /** 数据 */
      data: data['time'].map((x, j) => {
        return {
          x: parseInt(x, 10),
          y: stepList[0][j] === 0 ? 0 : stepList[step - 1][j] / stepList[0][j]
        };
      }),
      dashStyle: 'Solid',
      /** 线条宽度 */
      lineWidth: 1,
      /** 数据点标记 */
      marker: {
        radius: i + 2
      },
      /** 名称 */
      name: '',
      type: 'spline',
      pointPlacement: 'on'
    });

    return chartList;
  }

  createFunnel(queryParams) {
    console.log(JSON.stringify(queryParams));
    const options = {
      headers: this.headers
    };
    return this.http
      .post(this.createFunnelUrl, JSON.stringify(queryParams), options)
      .pipe(
        tap(() => {
          this.commonService.clearDimensionCache(queryParams.table.id)
        }),
        catchError(this.handleError)
      );
  }
  deleteFunnel(queryParams) {
    const options = {
      params: new HttpParams({ fromObject: queryParams })
    };
    return this.http
      .get(this.deleteFunnelUrl, options)
      .pipe(
        tap(() => {
          this.commonService.clearDimensionCache()
        }),
        catchError(this.handleError)
      );
  }
  updateFunnel(queryParams) {
    console.log(JSON.stringify(queryParams));
    const options = {
      headers: this.headers
    };
    return this.http
      .post(this.updateFunnellUrl, JSON.stringify(queryParams), options)
      .pipe(catchError(this.handleError));
  }

  listFunnels(queryParams) {
    const options = {
      headers: this.headers,
      params: new HttpParams({ fromObject: queryParams })
    };
    return this.http
      .get<any[]>(this.listFunnelUrl, options)
      .pipe(catchError(this.handleError));
  }
  getFunnelDetail(queryParams) {
    const options = {
      params: new HttpParams({ fromObject: queryParams })
    };
    return this.http
      .get<any>(this.getFunnelDetailUrl, options)
      .pipe(catchError(this.handleError));
  }

  queryView(queryParams) {
    console.log(JSON.stringify(queryParams));
    const options = {
      headers: this.headers
    };
    const id = queryParams.funnel_id
    this.fetchingFunnels.push(id)
    this.queryInfo[id] = this.queryInfo[id] || []
    return this.http
      .post(this.queryViewUrl, JSON.stringify(queryParams), options)
      .pipe(
        catchError(this.handleError),
        tap(e => {
          this.queryInfo[id].push(e)
        }, e => {
          this.fetchEnd(id)
        })
      );
  }

  getViewData(queryParams) {
    const options = {
      headers: this.headers
    };
    const id = queryParams.funnel_id
    return this.http
      .post(this.getViewDataUrl, JSON.stringify(queryParams), options)
      .pipe(
        catchError(this.handleError),
        tap(e => {
          if (e['status'] === 'success') {
            this.fetchEnd(id)
          }
        }, e => {
          this.fetchEnd(id)
        })
      );
  }

  cancelRequest(queryParams) {
    const options = {
      headers: this.headers
    };
    return this.http
      .post(
        this.cancelUrl,
        JSON.stringify(queryParams),
        options
      )
      .pipe(catchError(this.handleError));
  }

  cancelFetchData (funnelID) {
    const queryParams = this.queryInfo[funnelID] || []
    if (queryParams.length) {
      forkJoin(
        queryParams.map(params => this.cancelRequest(params))
      ).subscribe()
      this.fetchEnd(funnelID, true)
    }
  }

  isFetching (funnelID) {
    return this.fetchingFunnels.includes(funnelID)
  }

  fetchEnd (funnelID, endAll?: boolean) {
    this.fetchingFunnels.splice(this.fetchingFunnels.indexOf(funnelID), 1)
    if (endAll) {
      this.fetchingFunnels.splice(this.fetchingFunnels.indexOf(funnelID), 1)
    }
    this.queryInfo[funnelID] = []
  }
}
