/// <reference lib="webworker" />

import {getUuid} from "../shared/utils/generator";
import {SocketReqAction, SocketResAction, SocketWorkReqParams, SocketWorkResParams} from "../interface/worker";
import {ChartQueryParamInfo} from "../interface/query";
import {ChartResponse, ChartResponseStatus} from "../interface/response";
import {preprocess} from "../shared/utils/preprocess";
import {environment} from 'src/environments/environment';
import {Observable, of, Subscriber, throwError} from "rxjs";
import {shareReplay, tap, timeout} from "rxjs/operators";


const CLOSE_DURATION = 1000 * 60 * 30;// 30 Min 无活跃查询 断开socket;
const ALVIE_CHECK = '[ALIVE_CHECK]';
const MAX_RETRY = 2;
const CHECK_ALIVE_QUERY_DURATION = 1000 * 10; // 10秒检查一次 有效的查询；
const MAX_SILENT_TIME = 1000 * 60 // 1分钟内query无响应消息 则返回失败

class SocketClientWorker {
  clientKey: string;
  private retryCount: number = 0;
  private recoveryTimer: number;
  private closeTimer: number;
  private autoCheckTimer: number;
  private isIDCEnv: boolean;
  private socket: WebSocket;
  private keysMap: { [reqKey: string]: ChartQueryParamInfo } = {};
  private queryAliveMap: { [reqKey: string]: number } = {};
  private createList: SocketWorkReqParams[] = [];
  private aliveSubscriber: Subscriber<string>;
  private aliveObservable: Observable<string>;

  constructor() {
    addEventListener('message', (ev) => {
      const param = ev.data as SocketWorkReqParams;
      receiveConsole(param, Object.keys(this.keysMap));
      clearTimeout(this.closeTimer);
      switch (param.type) {
        case SocketReqAction.SET_ENV_IDC:
          this.isIDCEnv = true;
          break;
        case SocketReqAction.CREATE_CLIENT:
          this.getSocketClient(param);
          break;
        case SocketReqAction.CHECK_ALIVE:
          this.checkAlive(param);
          break;
        case SocketReqAction.CLOSE_CLIENT:
          delete this.keysMap[param.queryId];
          delete this.queryAliveMap[param.queryId];
          this.checkPageActive();
          break;
        case SocketReqAction.LISTEN_CHART_DATA:
          if (!param.queryId) {
            console.error('Query Id 不存在')
            return;
          }
          this.keysMap[param.queryId] = param.data;
          this.queryAliveMap[param.queryId] = Date.now();
          break;
      }
    });
    this.checkAliveQuery();
  }


  private socketPath() {
    return this.getProtocol() + this.getHost() + '/thor/ws?session-id=' + this.clientKey;
  }

  private getHost() {
    // return location.host
    const path = environment.SOCKET_PATH;
    return this.isIDCEnv ? path.replace('wemomo.com', 'momo.com') : path;
  }

  private getProtocol() {
    return this.getHost().includes('wemomo.com')
      || location.protocol.startsWith('https')
      || environment.BE_URL.startsWith('https') ? 'wss://' : 'ws://';
  }

  sendMsgToPage(param: SocketWorkResParams) {
    // @ts-ignore;
    postMessage(param);
  }

  getSocketClient(param: SocketWorkReqParams) {
    this.createList.push(param);
    if (this.clientKey) {
      this.checkSocketAlive().subscribe(status => {}, error => {
        console.error(error)
        this.creatSocket();
      })
      return
    }
    this.creatSocket();
  }

  creatSocket() {
    if (this.socket && this.socket.readyState === WebSocket.OPEN) {
      this.socket.close();
    }
    if (!this.clientKey) {
      this.clientKey = 's-' + getUuid();
    }
    this.socket = new WebSocket(this.socketPath());
    this.socket.addEventListener('open', this.onOpen);
    this.socket.addEventListener('message', this.onMsg);
    this.socket.addEventListener('close', this.onClose);
    this.socket.addEventListener('error', this.onError);
  }

  checkAlive(param: SocketWorkReqParams) {
    this.checkSocketAlive().subscribe(v => {
      console.log('存活检查成功');
      this.sendMsgToPage({
        queryId: param.queryId,
        status: 0,
        type: SocketResAction.SEND_STATUS,
        data: {message: v}
      })
    }, error => {
      console.log('存活检查失败', error);
      this.sendMsgToPage({
        queryId: param.queryId,
        status: 1,
        type: SocketResAction.SEND_STATUS,
        data: {message: error?.toString()}
      })
      this.destroySocket()
    });
  }

  // 设备进入睡眠后再次打开。Safari Socket实际已经断开 但是状态不变；尝试发送消息CheckAlive；
  checkSocketAlive() {
    if (!this.socket) {
      return throwError('未建立Websocket')
    }
    switch (this.socket.readyState) {
      case WebSocket.CONNECTING:
        return of('Connecting')
      case WebSocket.OPEN:
        if (!this.aliveObservable) {
          this.aliveObservable =  new Observable<string>(subscriber => {
            this.aliveSubscriber = subscriber;
            this.socket.send(ALVIE_CHECK);
          }).pipe(
            timeout(1000),
            tap(() => {}, e => this.aliveSubscriber = null, () => this.aliveSubscriber = null),
            shareReplay(1)
          )
        }
        return this.aliveObservable;
      default:
        return throwError('readyState:' + this.socket.readyState)
    }
  }

  private aliveReceived() {
    this.aliveSubscriber.next('Alive');
    this.aliveSubscriber.complete();
    this.aliveObservable = null;
    this.clearCreateSocketCallback();
  }

  private clearCreateSocketCallback() {
    while (this.createList.length) {
      const param = this.createList.shift();
      this.sendMsgToPage({
        type: SocketResAction.SEND_CLIENT,
        status: this.clientKey ? 0 : 1,
        queryId: param.queryId,
        data: this.clientKey
      })
    }
  }

  private get hasProcessingQuery(): boolean {
    return !!Object.keys(this.keysMap).length || !!this.createList.length
  }

  private destroySocket() {
    if (this.socket && this.socket.readyState === WebSocket.OPEN) {
      this.socket.close();
    }
    clearTimeout(this.autoCheckTimer);
    clearTimeout(this.closeTimer);
    this.socket = null;
    if (!this.hasProcessingQuery) {
      this.clientKey = null;
      this.retryCount = 0;
    }
  }

  private onOpen = (ev) => {
    console.log('[Socket Open]', this.clientKey)
    this.retryCount = 0;
    this.clearCreateSocketCallback();
  }
  private onMsg = (ev) => {
    try {
      if (ev.data?.endsWith(ALVIE_CHECK)) {
        this.aliveReceived();
        return;
      }
      // console.log('%c Socket Msg', 'color: #38d033;background: #f2f3f2;border:1px solid #38d033;border-radius: 2px; padding: 0 4px;')
      this.checkPageActive();
      const res = JSON.parse(ev.data) as ChartResponse;
      const key = res.data.query_id;
      if (!this.keysMap[key]) {
        console.error('错误的消息', this.socket.readyState, res, Object.keys(this.keysMap));
        return;
      }
      this.queryAliveMap[key] = Date.now();
      if (res.meta.code) {
        this.sendMsgToPage({
          queryId: key,
          status: 1,
          type: SocketResAction.SEND_DATA,
          data: {message: res.meta.message, status: ChartResponseStatus.ERR}
        });
        delete this.keysMap[key];
        delete this.queryAliveMap[key];
        return;
      }
      const data = res.data;
      if (data.status === ChartResponseStatus.SUCCESS) {
        console.time('S');
        const res = preprocess(data, this.keysMap[key]);
        data.dataSource = res;
        console.timeEnd('S');
        delete this.keysMap[key];
        delete this.queryAliveMap[key];
      }
      this.sendMsgToPage({queryId: key, status: 0, type: SocketResAction.SEND_DATA, data})
    } catch (e) {
      console.error(e);
    }
  }
  private onClose = (ev) => {
    console.log('[Socket Close]');
    this.destroySocket();
    if (this.hasProcessingQuery) {
      this.recoverySocket();
    }
  }
  private onError = (ev) => {
    console.error(ev)
    console.log('[Socket Error]', this.clientKey)
    this.destroySocket();
    // if (this.hasProcessingQuery) {
    //   this.recoverySocket();
    // }
  }

  private recoverySocket() {
    clearTimeout(this.recoveryTimer);
    this.recoveryTimer = setTimeout(() => {
      console.log('尝试重连');
      this.checkSocketAlive().subscribe(v => {
        console.log('checkSocketAlive yes!')
        this.retryCount = 0;
      }, e => {
        console.log('checkSocketAlive no!')
        if (this.retryCount >= MAX_RETRY) {
          console.log('重试次数过多');
          this.clearHandler();
          this.destroySocket();
          return;
        }
        this.retryCount++;
        console.log(`第${this.retryCount}次重建Socket`, this.clientKey);
        this.creatSocket()
      })
    }, 5000) as number;
  }

  private clearHandler() {
    this.clearCreateSocketCallback();
    Object.keys(this.keysMap).forEach(v => this.sendFailed(v));
    this.keysMap = {};
    this.queryAliveMap = {};
  }

  private sendFailed(queryId: string, errorMsg?: string) {
    errorMsg = errorMsg || '网络错误';
    this.sendMsgToPage({type: SocketResAction.SEND_DATA, status: -1, queryId, data: {message: errorMsg}})
  }

  private checkPageActive() {
    if (!this.hasProcessingQuery) {
      clearTimeout(this.closeTimer);
      this.closeTimer = setTimeout(() => {
        if (!this.hasProcessingQuery) {
          this.destroySocket();
          this.clearCreateSocketCallback();
        }
      }, CLOSE_DURATION) as number;
    }
  }

  // 后端长时间不返回时 查询标记失败；
  private checkAliveQuery() {
    const now = Date.now();
    Object.keys(this.queryAliveMap).forEach(k => {
      if (!this.keysMap[k]) {
        delete this.queryAliveMap[k];
        return;
      }
      if (now - this.queryAliveMap[k] > MAX_SILENT_TIME) {
        delete this.queryAliveMap[k];
        delete this.keysMap[k];
        this.sendFailed(k);
      }
    })
    this.autoCheckTimer = setTimeout(() => this.checkAliveQuery(), CHECK_ALIVE_QUERY_DURATION)
  }
}

function receiveConsole(param: SocketWorkReqParams, queryKeys: string[]) {
  console.log('%c [Work ' + SocketReqAction[param.type] + ']', 'color:' + style(param.type),  {id: param.queryId, list: queryKeys})
}

function style(type: SocketReqAction) {
  switch (type) {
    case SocketReqAction.LISTEN_CHART_DATA:
      return '#fabe49';
    case SocketReqAction.CREATE_CLIENT:
      return '#1890ff'
    case SocketReqAction.CHECK_ALIVE:
      return '#38bc31'
    case SocketReqAction.CLOSE_CLIENT:
      return '#ff4aa6'
  }
}

new SocketClientWorker()
