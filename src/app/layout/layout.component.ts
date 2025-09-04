import {Component, ElementRef, HostBinding, OnInit, ViewChild,} from "@angular/core";
import {CommonService} from "../core/services/common.service";
import {ExploreService} from "../core/services/explore.service";
import {NzMessageService, NzNotificationService, NzOptionComponent, NzTooltipDirective} from "ng-zorro-antd";
import {I18nService} from "../core/services/i18n.service";
import {GlobalStateItem, SettingsService} from "../core/services/settings.service";
import {LocalType, UserCustomSetting} from "../interface/base";
import {TrackServerReqService} from "../core/services/track-server-req.service";
import {AppInfo} from "../interface/track-meta";
import {Location} from "@angular/common";
import {NavigationEnd, Router} from "@angular/router";
import {fixImgUrl} from "../shared/utils/dictionary";
import { DashboardService } from "../core/services/dashboard.service";
import { DeviceService } from "../core/services/device.service";

@Component({
  selector: "app-layout",
  templateUrl: "./layout.component.html",
  styleUrls: ["./layout.component.less"]
})
export class LayoutComponent implements OnInit {
  title = "tantan thor";
  LocalType = LocalType;
  stateLoading = false;
  globalStates: GlobalStateItem[] = [];
  appList: AppInfo[] = [];
  avatar: string;
  hideAppSelect = false;
  defaultDashboard = '/dashboard'
  @ViewChild(NzTooltipDirective) toolTip: NzTooltipDirective
  @ViewChild('input') myInput: any
  @HostBinding('class.is_mobile') get isMobile () {
    return this.deviceService.isMobile;
  }
  constructor(
    private router: Router,
    private trackServerReqService: TrackServerReqService,
    private settingsService: SettingsService,
    private commonService: CommonService,
    private i18nService: I18nService,
    private exploreService: ExploreService,
    private permissionService : DashboardService,
    private notice :NzNotificationService,
    private deviceService: DeviceService,
  ) {
  }

  ngOnInit() {
    this.trackServerReqService.getAppList().subscribe(v => {
      this.appList = v;
      this.updateDefaultDashboard();
    })
    this.trackServerReqService.getUserInfo().subscribe(v => {
      this.avatar = fixImgUrl(v.photo);
    })
    this.router.events.subscribe(x => {
      if (x instanceof NavigationEnd) {
        // 当导航成功结束时执行
        this.hideAppSelect = location.pathname.startsWith('/analysis')
        this.updateDefaultDashboard();
      }
    });
    this.updateStates();
    this.hideAppSelect = location.pathname.startsWith('/analysis')
  }

  get curApp() {
    return this.trackServerReqService.appId;
  }

  get corp() {
    return this.settingsService.corp;
  }

  get tryClickhouse() {
    return this.settingsService.tryClickhouse;
  }

  get showChainRatio() {
    return this.settingsService.showChainRatio;
  }

  get showLabel(){
    return this.settingsService.showLabel;
  }

  get xAxisTimeBase() {
    return this.settingsService.xAxisTimeBase;
  }

  get username() {
    return this.trackServerReqService.ageisUserInfo?.name;
  }

  get curLang() {
    return this.i18nService.local;
  }

  updateDefaultDashboard() {
    const d = this.settingsService.getCfg('dashboard');
    this.defaultDashboard = '/dashboard' + (d ? "/" + (d[this.trackServerReqService.currentApp.projectScheme] || '') : '');
  }

  changeApp(id: number) {
    this.trackServerReqService.changeCurrentApp(id)
    if (!location.pathname.startsWith('/dashboard') && !location.pathname.startsWith('/crowd/event-flow')) {
      this.router.navigate(['/location-reload'])
    }
    this.updateDefaultDashboard();
  }

  showWarning(app: AppInfo) {
    const maintainer: string[] = []
    this.permissionService.getDashboardPermissions(`${app.projectScheme}-basic`, true).subscribe(v=>{
      v.items.forEach(i=>{
        if (i.priv_type === 'maintainer') {
          maintainer.push(i.username)
        }
      })
      if (app.role === 'deny') {
        this.notice.warning('提示',`无权限访问，如需查看请联系项目管理员${maintainer.toString()}添加`)
        return
      }
    })
  }

  changeCorp(v: string) {
    this.settingsService.updateCustomSetting('curCorp', v).subscribe();
  }

  changeShowChainRatio(v: boolean) {
    this.settingsService.updateCustomSetting('showChainRatio', v).subscribe();
  }

  changeShowLabel(v:boolean){
    this.settingsService.updateCustomSetting('showLabel', v).subscribe();

  }

  changeXAxisTimeBase(v: UserCustomSetting['xAxisTimeBase']) {
    this.settingsService.updateCustomSetting('xAxisTimeBase', v).subscribe();
  }

  updateStates() {
    // this.stateLoading = true;
    // this.settingsService.getGlobalState()
    //   .subscribe(v => this.globalStates = v, null, () => {
    //     setTimeout(() => {
    //       this.stateLoading = false
    //     }, 500)
    //   });
  }

  clearCache() {
    setTimeout(() => {
      this.exploreService.clearCacheReload();
    });
  }

  filterAppList(inputValue: string, option: NzOptionComponent): boolean {
    let schema = this.appList.find(item=>item.projectId === option.nzValue)?.projectScheme
    return (option.nzLabel+ option.nzValue + schema ).includes(inputValue);
  }

}
