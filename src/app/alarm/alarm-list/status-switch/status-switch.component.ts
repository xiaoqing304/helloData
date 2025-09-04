import {Component, Input, OnInit} from '@angular/core';
import {AlarmInfo} from "../../alarm.type";
import {AlarmService} from "../../alarm.service";
import {CommonService} from "../../../core/services/common.service";

@Component({
  selector: 'app-status-switch',
  templateUrl: './status-switch.component.html',
  styleUrls: ['./status-switch.component.css']
})
export class StatusSwitchComponent implements OnInit {
  private info: AlarmInfo;
  @Input() set alarm (v: AlarmInfo) {
    this.switchValue = !!v?.status
    this.info = v
  };
  get alarm () {
    return this.info
  }
  switchValue = false;
  loading = false;

  constructor(
    private alarmService: AlarmService,
    private commonService: CommonService
  ) { }

  get username () {
    return this.commonService.ldapName
  }
  get isSuper() {
    return this.commonService.isSuperman()
  }

  ngOnInit(): void {
  }

  clickSwitch(): void {
    if (this.username !== this.alarm.administrator) return;
    if (!this.loading) {
      this.loading = true;
      this.alarmService.changeStatus(this.alarm.id, !this.alarm.status).subscribe(v => {
        this.switchValue = !this.switchValue;
        this.alarm.status = +!this.alarm.status
        this.loading = false;
      }, error => {
        this.loading = false;
      })
    }
  }

}
