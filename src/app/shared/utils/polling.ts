import {Observable, of, Subject, throwError, interval} from "rxjs";
import {mergeMap, repeatWhen, tap, timeoutWith} from "rxjs/operators";

const TASK_TIME_OUT = 30 * 60 * 1000;
const TIME_OUT = 2000
const TIME_INTERVAL = 1000

export function chartPolling(request: () => Observable<any>) {
  const trigger$ = new Subject()
  const request$ = request().pipe(
    repeatWhen(() => trigger$.asObservable()),
    tap(e => {
      switch (e.status) {
        case 'success':
          trigger$.complete()
          break
        case 'processing':
          setTimeout(() => {
            trigger$.next()
          }, TIME_INTERVAL)
          break
        case 'error':
          trigger$.complete()
          break
      }
    }, e => trigger$.complete()),
  );
  const taskTimeout = Date.now() + TASK_TIME_OUT;
  return request$.pipe(
    timeoutWith(TIME_OUT, request$),
    mergeMap(v => {
      if (v.status === 'processing' && Date.now() > taskTimeout) {
        return throwError({status: 200, response: {meta: {message: '查询超时'}}})
      } else {
        return of(v)
      }
    })
  )
}

export function trackPolling<T>(request: () => Observable<T>, intervalTime = 3000): Observable<T> {
  return interval(intervalTime).pipe(mergeMap(v => request()));
}
