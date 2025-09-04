import {Injectable, OnDestroy} from '@angular/core';
import {Observable, of, Subscriber, throwError} from "rxjs";
import {
  SocketReqAction,
  SocketResAction,
  SocketWorkReqParams,
  SocketWorkResParams,
  WorkerMessageType, WorkerReqParams
} from "../../interface/worker";
import {chartPolling} from "../../shared/utils/polling";
import {HttpClient} from "@angular/common/http";
import {NzNotificationService} from "ng-zorro-antd";
import {ChartQueryParamInfo} from "../../interface/query";
import {getUuid} from "../../shared/utils/generator";
import {map} from "rxjs/operators";
import {preprocess} from "../../shared/utils/preprocess";
import {urlFix} from "../../shared/utils/urlFix";

@Injectable({
  providedIn: 'root'
})
export class BackRequestService implements OnDestroy {

  usePolling = location.hostname === 'hellodata.hellogroup.com';
  socketWorker: Worker;
  pollingWorker: Worker;
  requestMap: { [k: string]: Subscriber<any> } = {}
  i = 0;

  constructor(
    private http: HttpClient,
    private nzNotificationService: NzNotificationService,
  ) {
    this.init();
    document.addEventListener("visibilitychange", this.pageVisibleChange);
  }

  ngOnDestroy() {
    if (this.socketWorker) {
      this.socketWorker.terminate();
    }
    document.removeEventListener("visibilitychange", this.pageVisibleChange);
  }

  pageVisibleChange = () => {
    if (!document.hidden) {
      this.sendRequest({type: SocketReqAction.CHECK_ALIVE, queryId: getUuid()})
    }
  }

  init() {
    if (!this.usePolling && typeof Worker !== 'undefined') {
      this.socketWorker = new Worker('../socket.worker', {type: 'module'})
      this.socketWorker.addEventListener('message', (ev) => {
        // console.log('%c Page Receive' + new Date().toLocaleTimeString(), 'color: #ffad27;background: #fff3e0;border: 1px solid;padding: 2px 6px;')
        const data = ev.data as SocketWorkResParams;
        switch (data.type) {
          case SocketResAction.SEND_CLIENT:
            const suber = this.requestMap[data.queryId];
            this.requestMap[data.queryId] = null;
            if (data.status) {
              suber?.error('webSocket创建失败')
            } else {
              suber?.next(data.data);
              suber?.complete();
            }
            break;
          case SocketResAction.SEND_DATA:
            this.receiveWorkMsg(data)
            break;
          case SocketResAction.SEND_STATUS:
            console.log('[Socket Status]', data.data?.message)
            break;
        }
      })
      if (document.cookie.includes('ENV_IDC=1')) {
        this.sendRequest({type: SocketReqAction.SET_ENV_IDC})
      }
    // } else if (this.usePolling && typeof Worker !== 'undefined') {
    //   this.pollingWorker = new Worker('../request.worker', {type: 'module'})
    //   this.pollingWorker.addEventListener('message', (ev) => {
    //     // console.log('%c Page Receive' + new Date().toLocaleTimeString(), 'color: #ffad27;background: #fff3e0;border: 1px solid;padding: 2px 6px;')
    //     const type = ev.data?.type as WorkerMessageType;
    //     const data = ev.data?.data;
    //     const suber = this.requestMap[data.key];
    //     switch (type) {
    //       case WorkerMessageType.RESPONSE:
    //         if (data.statusCode !== 0) {
    //           suber?.error(data.data);
    //         }
    //         suber?.next(data.data)
    //         break;
    //       case WorkerMessageType.NOTIFY:
    //         if (data.type === 'success') {
    //           suber?.complete()
    //         } else {
    //           suber?.error()
    //         }
    //     }
    //   })
    }
  }

  createSocketClient(): Observable<string> {
    if (!this.socketWorker) {
      return throwError('NOT_USE_WORKER')
    }
    const k = getUuid();
    this.sendRequest({type: SocketReqAction.CREATE_CLIENT, queryId: k})
    return new Observable<string>(subscriber => {
      this.requestMap[k] = subscriber;
    })
  }

  fetchChartData<T>(url: string, params: ChartQueryParamInfo): Observable<T> {
    const k = params.client_qid;
    if (this.socketWorker) {
      return new Observable<T>(subscriber => {
        this.requestMap[k] = subscriber;
        this.sendRequest({
          type: SocketReqAction.LISTEN_CHART_DATA,
          queryId: k,
          data: params
        })
      })
    } else if (this.pollingWorker) {
      return new Observable<T>(subscriber => {
        this.requestMap[k] = subscriber;
        this.pollingWorker.postMessage({
          type: WorkerMessageType.REQUEST,
          data: {
            key: k,
            url: urlFix(url),
            params,
            headers: {
              'point-aegis-token': new URLSearchParams(location.search).get('token') || localStorage.getItem('token') || ''
            },
            autoPolling: true
          } as WorkerReqParams
        })
      })
    }


    return chartPolling(
      () => this.http.post(url, params, {headers: {'content-type': 'application/json;charset=utf-8;'}})
        .pipe(map((v: any) => {
          if (v.status === 'success') {
            v.dataSource = preprocess(v, params)
          }
          return v;
        }))
    )
  }


  sendRequest(data: SocketWorkReqParams) {
    try {
      this.socketWorker.postMessage(data);
    } catch (e) {
      console.error(e)
    }
  }

  receiveWorkMsg(params: SocketWorkResParams) {
    if (this.requestMap[params.queryId]) {
      if (this.requestMap[params.queryId].closed) {
        delete this.requestMap[params.queryId];
        this.closeQuery(params.queryId);
        return;
      }
      if (params.status === 0) {
        this.requestMap[params.queryId].next(params.data)
        if (params.data?.status === 'success') {
          this.requestMap[params.queryId].complete();
          delete this.requestMap[params.queryId];
        }
      } else {
        this.requestMap[params.queryId].error(params.data);
        this.nzNotificationService.error('查询失败', params.data?.message, {nzDuration: 10000})
      }
    } else {
      console.error('WorkRequest Error: ' + params.queryId)
    }
  }

  closeQuery(queryId: string) {
    if (this.socketWorker) {
      this.sendRequest({
        type: SocketReqAction.CLOSE_CLIENT,
        queryId: queryId,
        data: null
      })
    } else if (this.pollingWorker) {
      this.pollingWorker.postMessage({
        type: WorkerMessageType.REQUEST,
        data: {
          key: queryId,
          abort: true,
        } as WorkerReqParams
      })
    }

  }
}
