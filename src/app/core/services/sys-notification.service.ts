import { Injectable } from '@angular/core';
import {NzNotificationService} from "ng-zorro-antd";

@Injectable({
  providedIn: 'root'
})
export class SysNotificationService {

  allowNotification = true;

  constructor(
    private nzNotificationService: NzNotificationService
  ) {
    this.getNotificationPermission();
  }

  get pageVisible () {
    return document.visibilityState === 'visible';
  }

  notification(title: string, content: string, params?: {link?: string, onClick?: Function, type?: string, nzDuration?: number}) {
    const callback = params?.link ? () => {} : params?.onClick ? params.onClick : () => {};
    if (this.allowNotification && !this.pageVisible) {
      this.sysNotification(title, content, callback);
    } else {
      const noti = this.nzNotificationService.create(params?.type || 'info', title, content, {nzDuration: params?.nzDuration ?? 3000})
      const sub = noti.onClick.subscribe(v => {
        callback(v)
        sub.unsubscribe();
      });
    }
  }

  private sysNotification(title: string, content: string, callback: Function) {
    const notification = new Notification(title, {body: content, icon})
    notification.onclick = (ev) => {
      window.focus();
      notification.close();
      notification.onclick = null;
      callback(ev);
    };
  }

  private getNotificationPermission() {
    if (typeof Notification !== 'undefined') {
      const callback = result => {
        if (result === 'granted') {
          this.allowNotification = true;
        }
      }
      const promise = Notification.requestPermission(callback)
      if (promise) {
        promise.then(callback)
      }
    }
  }
}


const icon = 'https://auto.tancdn.com/v1/images/eyJpZCI6IjJNQjRLNVdERUFJN1dXU0xTNTdKUE40S0NLWFVBQyIsInciOjkyLCJoIjo5MiwiZCI6MCwibXQiOiJpbWFnZS9qcGVnIiwiZGgiOjEwODUwOTA3ODE2MzMzMzQ4NzUwfQ.png';
