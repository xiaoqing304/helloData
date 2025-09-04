import {
  HttpInterceptor,
  HttpResponseBase,
  HttpResponse,
  HttpErrorResponse,
  HttpRequest,
  HttpHandler,
  HttpEvent,
  HttpHeaders
} from '@angular/common/http';
import {Injector, Injectable} from '@angular/core';
import {NzNotificationService, NzMessageService,  NzModalService, NzModalRef} from 'ng-zorro-antd';
import {Observable, throwError, of} from 'rxjs';
import {environment} from 'src/environments/environment';
import {mergeMap, catchError} from 'rxjs/operators';
import {NzNotificationDataOptions} from "ng-zorro-antd/notification/typings";
import {ERROR_SILENT} from "../api";
import {urlFix} from "../../shared/utils/urlFix";

const CODEMESSAGE = {
  200: '服务器成功返回请求的数据。',
  201: '新建或修改数据成功。',
  202: '一个请求已经进入后台排队（异步任务）。',
  204: '删除数据成功。',
  400: '发出的请求有错误，服务器没有进行新建或修改数据的操作。',
  401: '用户没有权限（令牌、用户名、密码错误）。',
  403: '用户得到授权，但是访问是被禁止的。',
  404: '发出的请求针对的是不存在的记录，服务器没有进行操作。',
  406: '请求的格式不可得。',
  410: '请求的资源被永久删除，且不会再得到的。',
  422: '当创建一个对象时，发生一个验证错误。',
  500: '服务器发生错误，请检查服务器。',
  502: '网关错误。',
  503: '服务不可用，服务器暂时过载或维护。',
  504: '网关超时。'
};

@Injectable()
export class DefaultIntercepter implements HttpInterceptor {
  private firstLoad = true;
  private redirectTipRef: NzModalRef;
  constructor(
    private injector: Injector,
    private nzModalService: NzModalService
  ) {
  }

  options = {nzDuration: 10000};

  private get notification(): NzNotificationService {
    return this.injector.get(NzNotificationService);
  }

  private get msg(): NzMessageService {
    return this.injector.get(NzMessageService);
  }

  private checkStatus(ev: HttpResponseBase, req: HttpRequest<any>) {
    if ((ev.status >= 200 && ev.status < 300) || ev.status === 401) {
      return;
    }

    const errortext = CODEMESSAGE[ev.status] || ev.statusText;
    this.showError(req,`请求错误 ${ev.status}; ${ev.url}`, errortext, this.options);
  }

  private handleData(ev: HttpResponseBase, req: HttpRequest<any>): Observable<any> {
    if (ev.url.includes('.json') || ev.url.includes('/thor/meta/') || ev.url.includes('/actuator')) {
      if (ev instanceof HttpErrorResponse) {
        return throwError(ev);
      } else {
        return of(ev);
      }
    }
    this.checkStatus(ev, req);
    switch (ev.status) {
      case 200:
        if (ev instanceof HttpResponse) {
          const body: any = ev.body;
          this.checkRedirect(body);
          if (ev.url.includes('/javapoints/m') || ev.url.includes('/javapoints/validation')) {
            if (body?.ec !== 0) {
              console.error(ev, req)
              this.showError(req,'请求错误', body?.ec === 403 ? '登录过期' : body?.em || '', {nzDuration: 5000});
              return throwError(ev);
            } else {
              return of(new HttpResponse(Object.assign(ev, {body: body.data})))
            }
          } else if (body && body.meta && body.meta.code !== 0) {
            this.showError(req,'请求错误', body.meta.message, {nzDuration: 10000});
            return of(new HttpResponse(Object.assign(ev, {body: body.data})));

          } else if (body && body.statusCodeValue && body.statusCodeValue == 200) {//兼容配置工具请求返回数据格式
            return of(new HttpResponse(Object.assign(ev, {body: body.body})));
          } else {
            return of(new HttpResponse(Object.assign(ev, {body: body.data})));
          }
        } else {
          return of(ev)
        }
        break;
      case 401:
        this.showError(req,`未登录或登录已过期，请重新登录。`, ``, this.options);
        if (!environment.production) break;
        setTimeout(() => {
          location.reload()
        }, 500)
        break;
      case 404:
      case 500:
      case 502:
        this.showError(req,`服务内部错误:${ev.url}`, ``, this.options);
        return throwError(ev);
      case 504:
      case 405:
        return throwError(ev);
      default:
        if (ev instanceof HttpErrorResponse) {
          console.warn(
            '未可知错误，大部分是由于后端不支持CORS或无效配置引起',
            ev
          );
          return throwError(ev);
        }
        break;
    }
    return throwError(ev);
  }

  private checkRedirect(body: any) {
    if (body?.ec === 403) {
      const url = body.result + '?referer=' + (environment.production ? location.pathname + location.search : location.href);
      if (this.firstLoad && environment.production) {
        location.href = url;
      } else {
        this.redirectTip(url);
      }
    } else if (body?.ec === 401) {
      location.replace(location.origin + '/unauthorized');
    }
    this.firstLoad = false;
  }

  private showError(req: HttpRequest<any>, title: string, content: string, opt?: NzNotificationDataOptions) {
    if (req.headers.has(ERROR_SILENT)) {
      return;
    }
    this.notification.error(title, content, opt);
  }

  intercept(
    req: HttpRequest<any>,
    next: HttpHandler
  ): Observable<HttpEvent<any>> {
    const url = urlFix(req.url);

    const token = new URLSearchParams(location.search).get('token') || localStorage.getItem('token') || '';
    const user = new URLSearchParams(location.search).get('webauth_user') || localStorage.getItem('webauth_user') || '';
    const headers = {
      'point-aegis-token': token,
    }
    if (url.includes('/argosdata')) {
      headers['webauth-username'] = user;
      headers["x-forwarded-host"] = 'hellodata';
    }
    const newReq = req.clone({
      url, withCredentials: true,
      headers: req.headers.delete(ERROR_SILENT),
      setHeaders: headers
    });
    return next.handle(newReq).pipe(
      catchError((err: HttpErrorResponse) => this.handleData(err, req)),
      mergeMap((event: any) => {
        if (event instanceof HttpResponseBase) {
          return this.handleData(event, req);
        }
        return of(event);
      })
    );

  }


  private redirectTip(url: string) {
    if (this.redirectTipRef) {
      return;
    }
    let t = 10;
    this.redirectTipRef = this.nzModalService.confirm({
      nzTitle: '登陆失效',
      nzContent: t + 's后跳转登陆页',
      nzOkText: '立即跳转',
      nzOnOk: () => location.href = url,
      nzOnCancel: () => {
        clearInterval(timer);
        setTimeout(() => {
          this.redirectTipRef = null;
        }, 10000)
      }
    })
    const timer = setInterval(() => {
      if (t < 1) {
        clearInterval(timer)
        location.href = url
      }
      this.redirectTipRef.updateConfig({nzContent: --t + 's后跳转登陆页'})
    }, 1000);
  }

}
