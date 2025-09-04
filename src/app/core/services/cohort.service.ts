import { Injectable } from '@angular/core';
import {
  HttpClient,
  HttpErrorResponse,
  HttpHeaders,
  HttpParams
} from '@angular/common/http';
import { throwError, Observable } from 'rxjs';
import {catchError, shareReplay, tap} from 'rxjs/operators';
import {CommonService} from "./common.service";


@Injectable({
  providedIn: 'root'
})
export class CohortService {
  constructor(
    private http: HttpClient,
    private commonServices: CommonService
  ) { }
  private listCohortUrl = '/cohort/list';
  private createCohortUrl = '/cohort/create';
  private deleteCohortUrl = '/cohort/delete';
  private getCohortDetailUrl = '/cohort/detail';
  private updateCohortDetailUrl = '/cohort/update';
  private getCohortResultUrl = '/cohort/result';
  private getCohortQueryUrl = '/cohort/query';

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
  cohortListCache$: {[k: string]: Observable<any>} = {}

  listCohorts(queryParams, useCache?: boolean) {
    if (!useCache) {
      this.cohortListCache$[queryParams.fetch_all] = null;
    }
    if (!this.cohortListCache$[queryParams.fetch_all]) {
      const options = {
        headers: this.headers,
        params: new HttpParams({ fromObject: queryParams })
      };
      this.cohortListCache$[queryParams.fetch_all] = this.http
        .get(this.listCohortUrl, options)
        .pipe(catchError(this.handleError))
        .pipe(shareReplay(1))
    }
    return this.cohortListCache$[queryParams.fetch_all]
  }

  createCohort(queryParams) {
    const options = {
      headers: this.headers
    };
    return this.http
      .post(this.createCohortUrl, JSON.stringify(queryParams), options)
      .pipe(
        tap(() => {
          this.cohortListCache$ = {}
          this.commonServices.clearDimensionCache(queryParams.table.id)
        }),
        catchError(this.handleError)
      );
  }

  updateCohort(queryParams) {
    const options = {
      headers: this.headers
    };
    return this.http
      .post(this.updateCohortDetailUrl, JSON.stringify(queryParams), options)
      .pipe(catchError(this.handleError));
  }

  deleteCohort(queryParams) {
    const options = {
      headers: this.headers,
      params: new HttpParams({ fromObject: queryParams })
    };
    return this.http
      .get(this.deleteCohortUrl, options)
      .pipe(
        tap(() => {
          this.cohortListCache$ = {}
          this.commonServices.clearDimensionCache()
        }),
        catchError(this.handleError)
      );
  }

  getCohortDetail(queryParams) {
    const options = {
      params: new HttpParams({ fromObject: queryParams })
    };
    return this.http
      .get<any>(this.getCohortDetailUrl, options)
      .pipe(catchError(this.handleError));
  }

  getCohortResult(queryParams) {
    const options = {
      params: new HttpParams({ fromObject: queryParams })
    };
    return this.http
      .get(this.getCohortResultUrl, options)
      .pipe(catchError(this.handleError));
  }

  getCohortQuery(cohortId, clientQid, tableId) {
    const queryParams = {
      cohort_id: cohortId,
      client_qid: clientQid,
      table: tableId,
      source_page: 'cohort'
    };
    const options = {
      headers: this.headers,
    };
    return this.http.post(this.getCohortQueryUrl, JSON.stringify(queryParams), options).pipe(catchError(this.handleError));
  }





}
