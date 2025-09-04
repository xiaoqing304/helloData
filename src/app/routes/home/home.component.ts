import {AfterViewInit, Component, ElementRef, HostBinding, OnDestroy, OnInit, ViewChild} from '@angular/core';
import {BackgroundDrawer} from "./background";
import {TrackServerReqService} from "../../core/services/track-server-req.service";
import {DashboardPermission, PermissionName} from "../../shared/form-modal/modals/dashboard-form/type";
import {MetaService, Tables} from "../../core/services/meta.service";
import {AppInfo} from "../../interface/track-meta";
import {FormModalService} from "../../shared/form-modal/form-modal.service";
import { DashboardService } from 'src/app/core/services/dashboard.service';
import { NzNotificationService } from 'ng-zorro-antd';
import {DeviceService} from "../../core/services/device.service";
import {SettingsService} from "../../core/services/settings.service";

@Component({
  selector: 'app-home',
  templateUrl: './home.component.html',
  styleUrls: ['./home.component.less']
})
export class HomeComponent implements OnInit, AfterViewInit, OnDestroy {

  loading = true;
  bg: BackgroundDrawer;
  PermissionName = PermissionName;
  DashboardPermission = DashboardPermission;
  appList: AppInfo[] = [];
  tables: {[k: number]: Tables} = {}
  defaultDashboard: Record<string, string> = {}


  @ViewChild('pageContent', {static: false}) pageContent: ElementRef<HTMLElement>;
  @HostBinding('class.is_mobile') get isMobile () {
    return this.deviceService.isMobile;
  }
  constructor(
    private deviceService: DeviceService,
    private tsr: TrackServerReqService,
    private metaService: MetaService,
    private settingsService: SettingsService
  ) { }

  ngOnInit(): void {
    this.tsr.initialComplete().subscribe(v => {
      this.getTables();
      this.getAppList();
      this.settingsService.getUserInfo().subscribe(v => {
        this.defaultDashboard = this.settingsService.getCfg('dashboard')
        console.log(this.defaultDashboard)
      })
      this.loading = false;
    }, err => {
      this.loading = false;
    })

  }

  ngAfterViewInit() {
    this.bg = new BackgroundDrawer(this.pageContent.nativeElement);
    this.bg.drawInit();
  }

  ngOnDestroy() {
    this.bg.destroy();
  }

  getAppList() {
    this.tsr.getAppList().subscribe(v => {
      this.appList = v || [];
    })
  }

  get defaultDashboardId() {
    return this.defaultDashboard?.[this.tsr.currentApp?.projectScheme]
  }

  get emptyApps() {
    return !this.appList.length
  }

  get currentApp() {
    return this.tsr.currentApp;
  }

  get id() {
    return this.tsr.appId
  }
  set id(v){
    if (v == 1000015) {
      this.id = -9999999
    }
  }

  getTables() {
    this.metaService.getTables().subscribe(v => {
      this.tables = v.reduce((res, i) => {
        res[i.id] = i;
        return res;
      }, {})
    })
  }

  // changeAPP(id: number) {
  //   this.tsr.changeCurrentApp(id);
  // }

  // showPermission() {
  //   this.formModalService.showPermissionModal(this.currentApp.projectScheme + '-basic').subscribe()
  // }

  // showWarning(app: AppInfo) {
  //   const maintainer: string[] = []
  //   this.permissionService.getDashboardPermissions(`${app.projectScheme}-basic`, true).subscribe(v=>{
  //     v.items.forEach(i=>{
  //       if (i.priv_type === 'maintainer') {
  //         maintainer.push(i.username)
  //       }
  //     })
  //     if (app.role === 'deny') {
  //       this.notice.warning('提示',`无权限访问，如需查看请联系项目管理员${maintainer.toString()}添加`)
  //       return
  //     }
  //   })
  // }
}
