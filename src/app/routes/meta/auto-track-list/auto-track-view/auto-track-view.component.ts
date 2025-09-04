import {Component, OnDestroy, OnInit} from '@angular/core';
import {TrackServerReqService} from "../../../../core/services/track-server-req.service";
import {AutoTrackService} from "./auto-track.service";
import {Subscription} from "rxjs";
import {tap} from "rxjs/operators";
import {DeviceAutoTrackSnapshot} from "../../../../interface/track-meta";
import {NzModalService} from "ng-zorro-antd";
import {Router} from "@angular/router";

@Component({
  selector: 'app-auto-track-view',
  templateUrl: './auto-track-view.component.html',
  styleUrls: ['./auto-track-view.component.less'],
  providers: [
    AutoTrackService
  ]
})
export class AutoTrackViewComponent implements OnInit, OnDestroy {

  trackUrl = '';
  scheme = ''
  startedSelect = false;
  snapshot: DeviceAutoTrackSnapshot;

  private subs: Subscription[] = [];
  page = this.autoTrackService.page
  elements = this.autoTrackService.elements

  constructor(
    private tsr: TrackServerReqService,
    private autoTrackService: AutoTrackService,
    private router: Router,
    private nzModalService: NzModalService
  ) {
    this.subs.push(
      tsr.appChange.subscribe(v => {
        if (!this.tsr.currentApp.circleEnable) {
          this.nzModalService.warning({
            nzTitle: '项目还没有接入SDK，暂时无法使用圈选事件功能',
            nzContent: '请在APP接入挚数SDK后，联系系统管理员开启圈选事件功能。',
            nzOnOk: () => {
              this.router.navigate(['/meta/auto-track'])
            },
            nzClosable: false,
            nzMaskClosable: false,
            nzKeyboard: false
          })
          return;
        }
        this.scheme = tsr.currentApp.projectScheme;
        this.changeUrl();
        this.autoTrackService.startPolling();
      }),
      this.getSnapshot()
    )
  }

  changeUrl() {
    this.trackUrl = `${location.origin}/open-app/${this.scheme}/${this.tsr.ageisUserInfo.momoid}`
  }

  ngOnInit(): void {
  }

  ngOnDestroy() {
    while (this.subs.length) {
      this.subs.shift().unsubscribe();
    }
  }

  getSnapshot() {
    return this.autoTrackService.snapshot.subscribe(v => {
      if (v) {
        this.startedSelect = true;
      }
      this.snapshot = v;
    })
  }

}
