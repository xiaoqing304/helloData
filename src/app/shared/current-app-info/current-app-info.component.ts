import { Component, HostBinding, OnInit } from '@angular/core';
import { NzNotificationService } from 'ng-zorro-antd';
import { DashboardService } from 'src/app/core/services/dashboard.service';
import { DeviceService } from 'src/app/core/services/device.service';
import { MetaService, Tables } from 'src/app/core/services/meta.service';
import { TrackServerReqService } from 'src/app/core/services/track-server-req.service';
import { AppInfo } from 'src/app/interface/track-meta';
import { FormModalService } from 'src/app/shared/form-modal/form-modal.service';
import { DashboardPermission, PermissionName } from 'src/app/shared/form-modal/modals/dashboard-form/type';

@Component({
  selector: 'app-current-app-info',
  templateUrl: './current-app-info.component.html',
  styleUrls: ['./current-app-info.component.less']
})
export class CurrentAppInfoComponent implements OnInit {

  appList: AppInfo[] = [];
  loading = true;
  PermissionName = PermissionName;
  DashboardPermission = DashboardPermission;
  tables: {[k: number]: Tables} = {}
  @HostBinding('class.is_mobile') get isMobile () {
    return this.deviceService.isMobile;
  }
  constructor(
    private tsr: TrackServerReqService,
    private permissionService: DashboardService,
    private notice :NzNotificationService,
    private metaService: MetaService,
    private formModalService: FormModalService,
    private deviceService: DeviceService,
  ) { }

  ngOnInit(): void {
    this.tsr.initialComplete().subscribe(v => {
      this.getTables()
      this.getAppList();
      this.loading = false;
    }, err => {
      this.loading = false;
    })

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

  getAppList() {
    this.tsr.getAppList().subscribe(v => {
      this.appList = v || [];
    })
  }

  changeAPP(id: number) {
    this.tsr.changeCurrentApp(id);
  }

  showPermission() {
    this.formModalService.showPermissionModal(this.currentApp.projectScheme + '-basic').subscribe()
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

}
