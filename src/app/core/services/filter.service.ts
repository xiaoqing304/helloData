import {Injectable} from '@angular/core';
import {HttpClient} from "@angular/common/http";
import {map, tap} from "rxjs/operators";
import * as moment from "moment";
import {CommonService} from "./common.service";

const FILTER_URL = '/filter'
const FILTER_LIST = FILTER_URL + '/list'
const FILTER_DETAIL = FILTER_URL + '/detail'
const FILTER_UPDATE = FILTER_URL + '/update'
const FILTER_DELETE = FILTER_URL + '/delete'
const FILTER_CREATE = FILTER_URL + '/create'

export interface PreFilter {
  name: string;
  id: number;
  table: string;
  table_id: number;
  creator: string;
  update_time: string;
  create_time: string
  updater: string;
}

@Injectable({
  providedIn: 'root'
})
export class FilterService {

  constructor(
    private httpClient: HttpClient,
    private commonService: CommonService
  ) {
  }

  getFilterList() {
    return this.httpClient.get<PreFilter[]>(FILTER_LIST, {params: {fetch_all: '1'}})
      .pipe(map(v => {
        return v.sort((a, b) => +b.update_time - +a.update_time).map(i => ({
          ...i,
          create_time: moment(i.create_time).format('YYYY-MM-DD HH:mm:ss'),
          update_time: moment(i.update_time).format('YYYY-MM-DD HH:mm:ss'),
        }))
      }))
  }

  createFilter(preFilter) {
    return this.httpClient.post(FILTER_CREATE, preFilter).pipe(
      tap(() => {
        this.commonService.clearDimensionCache(preFilter?.table?.id)
      }),
    )
  }

  updateFilter(preFilter) {
    return this.httpClient.post(FILTER_UPDATE, preFilter).pipe(
      tap(() => {
        this.commonService.clearDimensionCache()
      }),
    )
  }

  deleteFilter(id) {
    return this.httpClient.get(FILTER_DELETE, {params: {filter_id: id}}).pipe(
      tap(() => {
        this.commonService.clearDimensionCache()
      }),
    )
  }

  getFilterDetail(id) {
    return this.httpClient.get<any>(FILTER_DETAIL, {params: {filter_id: id}})
      .pipe(map(v => {
        v?.filter?.child_filters?.forEach(i => {
          if (i.dim && i.dim.type && i.dim.identifier) {
            i.dim.field_type = i.dim.type;
            i.dim.id = i.dim.identifier;
          }
        })
        return v
      }))
  }
}
