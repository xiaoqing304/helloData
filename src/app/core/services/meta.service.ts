import { Injectable, OnInit } from '@angular/core';
import {
  HttpClient,
  HttpErrorResponse,
  HttpHeaders,
  HttpParams
} from '@angular/common/http';
import { throwError, Observable } from 'rxjs';
import {catchError, shareReplay, map, tap} from 'rxjs/operators';
import {TableInfo} from "../../interface/database";
import {CommonService} from "./common.service";

export interface TableFields {
  /** 该列数据类型 */
  data_type: string;
  /** 前端显示，列alias */
  alias: string;
  /** field id, 传输给后端使用 */
  id: number;
  /** 列的类型 */
  field_type: string;
  /** 是否是actor key，一个表里仅有一列 */
  actor_key?: boolean;
  /** 是否为time key，每个表里仅有一列 */
  time_key?: boolean;
}

export interface Tables {
  /** 表的字段数量 */
  columns: number;
  /** Hive表完全限定名称 */
  name: string;
  /** 表的展示名称 */
  alias: string;
  /** 表的ID */
  id: number;
  /** 表的类型，目前仅支持hive */
  type: string;
}

const DATABASE_API = '/meta/'
const TABLE_URL = '/table/table'
const LOOKUP_TABLE_URL = '/table/link_lookup_table'
const PATCH_CATE_URL = '/table/change_category'
// todo 3年后过期；（2021-07-09）
const Authorization = `Bearer eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJ0b2tlbl90eXBlIjoiYWNjZXNzIiwidXNlcl9pZCI6MTEwMDcxNCwianRpIjoiMjFlZDEwNDU0MWJmNGE1YzhlOWMzNWI1YjQ5YmE0ZGQiLCJleHAiOjE3MTI0ODQxNTB9.3MDmBzz74hQNawnyyYzBmy7ssJMTEWVb-gJcf1sZ6pY`;

@Injectable({
  providedIn: 'root'
})
export class MetaService {
  constructor(
    private http: HttpClient,
    private commonService: CommonService
  ) { }

  tableCache$: {[k: string]: Observable<TableInfo>} = {};
  private tables$: Observable<Tables[]>;

  private getDatasetUrl = '/table/tables';

  headers = new HttpHeaders({
    'Content-Type':
      'application/json;application/x-www-form-urlencodeed; charset=utf-8'
  });

  /** 获取dataset列表数据 */
  public getTables() {
    if (!this.tables$) {
      this.tables$ = this.http.get<Tables[]>(this.getDatasetUrl).pipe(
        shareReplay(1),
      );
    }
    return this.tables$;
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


  databaseCache$: Observable<string[]>;
  getDatabase(): Observable<string[]> {
    if (!this.databaseCache$) {
      const hp = new HttpParams().append('snippet', JSON.stringify({"type":"hive", "source": "data"}));
      this.databaseCache$ = this.http.post<{ status: number, databases: string[] }>(DATABASE_API, hp, {
        headers: {Authorization, 'Content-Type': 'application/x-www-form-urlencoded;'},
      }).pipe(map(v => v.databases), shareReplay(1));
    }
    return this.databaseCache$;
  }

  tablesCache$: {[k: string]: Observable<{name: string}[]>} = {};
  getDatabaseTables(database: string) {
    if (!this.tablesCache$[database]) {
      const hp = new HttpParams().append('snippet', JSON.stringify({"type":"hive", "source": "data"}));
      this.tablesCache$[database] = this.http.post<{status: number, tables_meta: {name: string}[]}>(DATABASE_API + database, hp, {
        headers: {Authorization, 'Content-Type': 'application/x-www-form-urlencoded;'},
      }).pipe(map(i => i.tables_meta), shareReplay(1));
    }
    return this.tablesCache$[database];
  }

  columnCache$: {[k: string]: Observable<string[]>} = {};
  getTableColumns(tableName: string) {
    if (!this.columnCache$[tableName]) {
      const [db, table] = tableName.split('.');
      const hp = new HttpParams().append('snippet', JSON.stringify({"type":"hive", "source": "data"}));
      this.columnCache$[tableName] = this.http.post<{status: number, columns: string[]}>(`${DATABASE_API}/${db}/${table}`, hp, {
        headers: {Authorization, 'Content-Type': 'application/x-www-form-urlencoded;'},
      }).pipe(tap(e => !e && (this.columnCache$[tableName] = null), e => this.columnCache$[tableName] = null), map(i => i?.columns || []), shareReplay(1));
    }
    return this.columnCache$[tableName];
  }

  getTableInfo(tableId: string | number): Observable<TableInfo> {
    if (!tableId) {
      return throwError('id不存在');
    }
    if (!this.tableCache$[tableId]) {
      this.tableCache$[tableId] = this.http.get<TableInfo>(TABLE_URL, {params: {table_id: tableId.toString()}})
        .pipe(tap(e => !e && this.clearTableInfoCache(tableId), e => this.clearTableInfoCache(tableId)), shareReplay(1));
    }
    return this.tableCache$[tableId];
  }

  clearTableInfoCache(tableId?: string | number) {
    if (tableId) {
      this.tableCache$[tableId] = null;
    } else {
      this.tableCache$ = {};
    }
  }

  createTable(params) {
    return this.http.put(TABLE_URL, params)
  }

  updateTableInfo(params) {
    return this.http.post(TABLE_URL, params)
      .pipe(tap(v => this.clearTableInfoCache(params.id)));
  }

  deleteTable(tableId: number) {
    return this.http.delete(TABLE_URL, {params: {table_id: tableId.toString()}})
  }

  linkLookupTable(params) {
    return this.http.get(LOOKUP_TABLE_URL, {params})
  }

  changeFieldsCategory(columns: number[], target_category: number, table_id: number) {
    return this.http.post(PATCH_CATE_URL, {target_category, columns, table_id})
      .pipe(tap(v => {
        this.clearTableInfoCache(table_id)
        this.commonService.clearDimensionCache(table_id)
      }))
  }
}





