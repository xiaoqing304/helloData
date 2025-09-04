import {ChartQueryParamInfo} from "./query";

export enum WorkerMessageType {
  REQUEST,
  RESPONSE,
  CONFIG,
  NOTIFY
}

export interface WorkerReqParams {
  key: string;
  url?: string;
  abort?: boolean;
  params?: any;
  headers?: any;
  autoPolling?: boolean;
  meta?: any;
}

export interface WorkerResParams {
  key: string;
  statusCode: number;
  data: any;
}

export enum SocketReqAction {
  CREATE_CLIENT, // 获取webSocket实例key
  LISTEN_CHART_DATA,// 通知Socket监听某个图表数据请求
  CLOSE_CLIENT,
  CHECK_ALIVE,
  SET_ENV_IDC
}

export enum SocketResAction {
  SEND_CLIENT, // socketWorker发送实例key
  SEND_DATA,// socketWorker发送数据
  SEND_STATUS
}

export interface SocketWorkReqParams {
  type: SocketReqAction;
  queryId?: string;
  data?: ChartQueryParamInfo;
}

export interface SocketWorkResParams {
  type: SocketResAction;
  status: number;
  queryId?: string;
  data: any
}
