/// <reference lib="webworker" />
import {ajax} from 'rxjs/ajax'
import {chartPolling} from "../shared/utils/polling";
import {WorkerMessageType, WorkerReqParams, WorkerResParams} from "../interface/worker";
import {Observable, of, Subscription, throwError} from "rxjs";
import {map, mergeMap, tap} from "rxjs/operators";
import {preprocess} from "../shared/utils/preprocess";


class HttpWorker {
  pollingSubs: {[k: string]: Subscription } = {}

  constructor() {
    this.listenMsg();
  }

  listenMsg() {
    addEventListener('message', ({ data }) => {
      log("Receive", data)
      if (data.type === WorkerMessageType.REQUEST) {
        this.onReceiveMsg(data.data as WorkerReqParams)
      } else {
      }
    });
  }

  onReceiveMsg(data: WorkerReqParams) {
    if (data.abort) {
      this.pollingSubs[data.key]?.unsubscribe();
      this.pollingSubs[data.key] = null;
      return;
    }
    if (data.autoPolling) {
      this.polling(data)
    } else if (data.url){
      request(data).subscribe(v => {
        this.onHttpRes(data, v)
      }, error => {
        this.onHttpRes(data, null, error)
      })
    }
  }

  onHttpRes(data: WorkerReqParams, res: any, error?: any) {
    const resMsg: WorkerResParams = {
      key: data.key,
      statusCode: 0,
      data: res
    }
    if (error) {
      console.log(error)
      if (error.status === 200) {
        resMsg.statusCode = error.response?.meta?.code;
        resMsg.data = error.response?.meta;
      } else {
        resMsg.statusCode = error.status || 999;
        resMsg.data = {message: '网络错误'}
      }
    }
    postMessage({type: WorkerMessageType.RESPONSE, data: resMsg});
  }

  polling(data: WorkerReqParams) {
    if (this.pollingSubs[data.key]) {
      this.pollingSubs[data.key].unsubscribe();
    }
    const queryParam = data.params;
    this.pollingSubs[data.key] = chartPolling(() => request(data))
      .pipe(tap(v => log('RES'), err => log('Error'), () => log('Complete')))
      .subscribe(v => {
        if (v.status === 'success' && queryParam?.view !== 'distribute_pre') {
          console.time('S');
          const res = preprocess(v, queryParam);
          console.timeEnd('S');
          v.dataSource = res;
        }
        this.onHttpRes(data, v)
      }, error => {
        this.onHttpRes(data, null, error)
        this.notify('error', data)
      }, () => {
        this.notify('success', data)
        this.pollingSubs[data.key] = null;
      })
  }

  notify(type: string, params?: WorkerReqParams) {
    postMessage({type: WorkerMessageType.NOTIFY, data: {type, params}});
  }
}

function request(data: WorkerReqParams): Observable<any> {
  return ajax({
    url: data.url,
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      ...data.headers,
    },
    withCredentials: true,
    body: data.params
  }).pipe(mergeMap(v => {
    if (v.status === 200 && v.response?.meta?.code === 0) {
      return of(v.response.data)
    } else {
      return throwError(v)
    }
  }))
}

function log(...info: any) {
  // console.log('%c Worker ' + new Date().toLocaleTimeString(), 'color: #1890ff;background: #f0f7ff;border: 1px solid;padding: 2px 6px;', ...info)
}

new HttpWorker();
