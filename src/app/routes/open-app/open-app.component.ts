import { Component, OnInit } from '@angular/core';
import {ActivatedRoute} from "@angular/router";
import {DomSanitizer, SafeUrl} from '@angular/platform-browser';

@Component({
  selector: 'app-open-app',
  templateUrl: './open-app.component.html',
  styleUrls: ['./open-app.component.less']
})
export class OpenAppComponent implements OnInit {

  url: SafeUrl;
  platform = {
    isIOS: false,
    isAndroid: false,
    isMobile: false,
    isWeixin: false,
    isWeibo: false,
    isQQ: false,
    isBaidu: false,
  }
  isValidate = false;
  constructor(
    private activatedRoute: ActivatedRoute,
    private domSanitizer: DomSanitizer
  ) { }

  ngOnInit(): void {

    this.getPlatform();
    const {scheme, reportId} = this.activatedRoute.snapshot.params;
    const {validate} = this.activatedRoute.snapshot.queryParams;
    this.isValidate = !!validate;
    this.url = this.domSanitizer.bypassSecurityTrustUrl(`${scheme}://report.com/?report_id=${reportId}${this.isValidate ? '&type=validate' : ''}`)
  }

  getPlatform() {
    const UA = window.navigator.userAgent;
    const platform = {
      isIOS: !!UA.match(/iOS|iPad|iPhone|iPod|Macintosh/i),
      isAndroid: !!UA.match(/Android/i),
      isMobile: !!UA.match(/iOS|iPad|iPhone|Android|windows Phone/i),
      // isQQ: !!UA.match(/qq/i),
      isWeixin: !!UA.match(/micromessenger/i),
      isWeibo: !!UA.match(/weibo/i),
      isQQ: false,
      isBaidu: !!UA.match(/baidubrowser/i),
    };

    // 在ios上
    // QQ内置浏览器： ua包含一个空格加QQ，但是不包含MQQBrowser
    // QQ浏览器： ua包含MQQBrowser但是不包含单独的QQ || /MQQBrowser/i.test(UA);
    const isIOSQQ = platform.isIOS && /\sQQ/i.test(UA);

    // 在Android上：只判断QQ内置浏览器，因为很多厂商的浏览器都包含MQQBrowser字段！
    // QQ内置环境: ua中有关键字 MQQBrowser， 并且后面包含一个【空白符 + QQ】字符；
    // QQ浏览器: 仅有【MQQBrowser】
    const isAndroidQQ = platform.isAndroid && /\sQQ/i.test(UA);

    platform.isQQ = platform.isIOS ? isIOSQQ : isAndroidQQ;

    Object.assign(this.platform, platform);
  }

}
