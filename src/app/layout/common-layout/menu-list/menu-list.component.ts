import { Component, OnInit } from '@angular/core';
import { NavigationEnd, Router } from '@angular/router';
import { SettingsService } from 'src/app/core/services/settings.service';
import { TrackServerReqService } from 'src/app/core/services/track-server-req.service';

@Component({
  selector: 'app-menu-list',
  templateUrl: './menu-list.component.html',
  styleUrls: ['./menu-list.component.less']
})
export class MenuListComponent implements OnInit {
  defaultDashboard = '/dashboard'
  constructor(
    private router: Router,
    private trackServerReqService: TrackServerReqService,
    private settingsService: SettingsService,
  ) { }

  ngOnInit(

  ): void {

    this.trackServerReqService.getAppList().subscribe(v => {
      this.updateDefaultDashboard();
    })

    this.router.events.subscribe(x => {
      if (x instanceof NavigationEnd) {
        this.updateDefaultDashboard();
      }
    });
  }

  updateDefaultDashboard() {
    const d = this.settingsService.getCfg('dashboard');
    this.defaultDashboard = '/dashboard' + (d ? "/" + (d[this.trackServerReqService.currentApp.projectScheme] || '') : '');
  }

}
