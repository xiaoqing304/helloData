import {ChangeDetectorRef, Component, Input, OnInit} from '@angular/core';
import {DashboardInfo} from "../../../../../../interface/dashboard";
import {CommonService} from "../../../../../../core/services/common.service";
import {FormModalService} from "../../../../../../shared/form-modal/form-modal.service";
import {SettingsService} from "../../../../../../core/services/settings.service";

@Component({
  selector: 'app-card-row',
  templateUrl: './card-row.component.html',
  styleUrls: ['./card-row.component.less']
})
export class CardRowComponent implements OnInit {

  isSuperman = this.commonService.isSuperman();
  @Input() row: DashboardInfo[] = [];
  @Input() gridCol: string;
  constructor(
    private commonService: CommonService,
    private settingsService: SettingsService,
    private cdr: ChangeDetectorRef
  ) { }

  ngOnInit(): void {
  }

  allEdit(item: DashboardInfo) {
    return item.creator === this.commonService.username || this.isSuperman;
  }

  isDefaultDashboard(item: DashboardInfo) {
    return item?.dashboard_id === this.settingsService.getCfg('dashboard_id');
  }


  isMyDashboard(item: DashboardInfo) {
    return item.creator === this.commonService.username
  }

  toggleDefault(ev, item: DashboardInfo) {
    ev.stopPropagation();
    this.settingsService.updateCustomSetting('dashboard_id', this.isDefaultDashboard(item) ? '' : item.dashboard_id)
      .subscribe(v => {
        this.cdr.detectChanges();
    })
  }

  edit(item: DashboardInfo) {
    const action = item.action?.find(i => i.icon === 'edit');
    action?.handler(item);
  }
  delete(item: DashboardInfo) {
    const action = item.action?.find(i => i.icon === 'delete');
    action?.handler(item);
  }
}
