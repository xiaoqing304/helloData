import {Component, HostBinding, OnDestroy, OnInit} from '@angular/core';
import {DashboardService} from "../../core/services/dashboard.service";
import {TrackServerReqService} from "../../core/services/track-server-req.service";
import {CommonService} from "../../core/services/common.service";
import {ActivatedRoute, Router} from "@angular/router";
import {of, Subscription} from "rxjs";
import {filter, map, mergeMap, tap} from "rxjs/operators";
import {DashboardPermission} from "../../shared/form-modal/modals/dashboard-form/type";
import { DeviceService } from 'src/app/core/services/device.service';

@Component({
  selector: 'app-dashboard-list',
  templateUrl: './dashboard-list.component.html',
  styleUrls: ['./dashboard-list.component.less']
})
export class DashboardListComponent implements OnInit, OnDestroy {

  menus = [];
  private dashboardId: string;
  private firstChange = true;
  private reqSub: Subscription;
  private appSub: Subscription;
  @HostBinding('class.is_mobile') get isMobile () {
    return this.deviceService.isMobile;
  }
  constructor(
    private activatedRoute: ActivatedRoute,
    private router: Router,
    private tsr: TrackServerReqService,
    private commonService: CommonService,
    private dashboardService: DashboardService,
    private deviceService: DeviceService,
  ) {
    this.appSub = tsr.appChange
      .pipe(mergeMap((appId, i) => {
        if (i !== 0) {
          this.router.navigateByUrl(`/dashboard/${this.tsr.currentApp.projectScheme}-basic`);
          return of([])
        }
        const childPath = location.pathname.split('/').pop()
        this.dashboardId = childPath;
        const scheme = childPath.split('-')[0];
        return this.tsr.getAppList().pipe(tap(list => {
          const app = list.find(i => i.projectScheme === scheme)
          if (!app) {
            this.router.navigateByUrl(`/dashboard/${this.tsr.currentApp.projectScheme}-basic`);
            return;
          }
          if (app.projectId !== appId) {
            if (app.role === DashboardPermission.deny) {
              this.router.navigateByUrl('/home');
            } else {
              this.tsr.changeCurrentApp(app.projectId, true);
            }
          }
        }))
      }))
      .subscribe(() => this.fetchData())
  }

  ngOnInit(): void {
  }

  ngOnDestroy() {
    this.appSub?.unsubscribe();
    this.reqSub?.unsubscribe();
  }

  fetchData() {

    this.reqSub?.unsubscribe();
    this.reqSub = this.dashboardService.listDashboard({fetch_all: 1}, true).subscribe(v => {
      const basic = {
        name: "基本概览",
        path: `/dashboard/${this.tsr.currentApp.projectScheme}-basic`,
        icon: ""
      }
      const publicDashboard = {
        name: "公共看板",
        children: []
      }
      const myDashboard = {
        name: "我的看板",
        children: []
      };
      v.forEach(item => {
        if (item.dashboard_id === `${this.tsr.currentApp.projectScheme}-basic`) {
          return;
        }
        const menu = {
          name: item.name,
          path: '/dashboard/' + item.dashboard_id
        };
        if (item.creator === this.commonService.username) {
          myDashboard.children.push(menu)
        } else {
          publicDashboard.children.push(menu)
        }
      })
      this.menus = [basic, myDashboard, publicDashboard];
    })
  }

}
