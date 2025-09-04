import { Component, OnInit } from '@angular/core';
import { Router } from '@angular/router';
import {NzNotificationService} from "ng-zorro-antd";
import {getUrlQuery, setUrlQuery} from "./shared/utils/cookie";

@Component({
  selector: 'app-root',
  templateUrl: './app.component.html',
  styleUrls: ['./app.component.css']
})
export class AppComponent implements OnInit {

  constructor(
    private router: Router,
    private nzModalService: NzNotificationService,
  ) {
    // 让antd先创建overlayContainer 避免遮挡。
    nzModalService.create('', '', '', {nzDuration: 1, nzClass: 'hide-noti'})
    this.checkRedirect();
  }
  ngOnInit() {
  }

  checkRedirect() {
    try {
      const referer = getUrlQuery('referer', location.href)
      console.log('referer', referer);
      if (referer) {
        if (referer.startsWith('http')) {
          location.href = setUrlQuery('token', getUrlQuery('token', location.href), referer)
        } else {
          this.router.navigateByUrl(referer)
        }
      }
    } catch (e) {

    }
  }
}

