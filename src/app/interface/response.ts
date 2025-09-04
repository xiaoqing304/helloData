export interface ResponseData<T> {
  data: T;
  meta: {
    code: number;
    message: string;
    version: string;
  }
}

// 成功： ChartDataResponse | 查询中： ChartProcessingResponse | 失败： ChartErrorResponse? null
export type ChartResponse = ResponseData<ChartResponseData | null>

export type ChartResponseData = ChartDataResponse | ChartProcessingResponse | ChartErrorResponse

export enum ChartResponseStatus {
  SUCCESS = 'success',
  WAIT = 'processing',
  ERR = 'error'
}

export interface ChartDataResponse {
  // todo
  result: any[];
  query_id: string;
  view_style: string;
  result_timestamp: number;
  status: ChartResponseStatus.SUCCESS;
  [k: string]: any;
}

export interface ChartProcessingResponse {
  cached_result:boolean; //是否命中缓存
  msg: string; // 排队中提示；不排队为 ''
  progress: number; // 查询进度
  query_id: string;
  hit_cache: boolean;
  status: ChartResponseStatus.WAIT;
  [k: string]: any;
}

export interface ChartErrorResponse {
  query_id: string;
  status: ChartResponseStatus.ERR;
  message: string;
  [k: string]: any;
}

export interface ChartQueryResponse {
  compare_statement_id?: string;
  query_client_qid: string;
  statement_id: number;
  [k: string]: any;
}

export interface TrackResponse<T> {
  ec: number;
  em: string;
  millisecond: number;
  data: T
  result?: string;
}

export enum LoadState {
  Initial,
  Running,
  Success,
  Failed,
  Canceled
}
