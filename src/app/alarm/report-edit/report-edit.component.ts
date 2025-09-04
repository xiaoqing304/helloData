import {Component, Input, OnInit} from '@angular/core';
import {FormBuilder, Validators} from "@angular/forms";
import {CommonService} from "../../core/services/common.service";
import {AlarmService} from "../alarm.service";
import {AlarmInfo, AlarmMetric, AlarmParams, AlarmRule, HELLO_DATA_PUSH, ReporterExtras} from "../alarm.type";
import {validateForm} from "../../shared/utils/form";
import {NzMessageService} from "ng-zorro-antd";
import {getUrlQuery} from "../../shared/utils/cookie";
import {environment} from 'src/environments/environment'

@Component({
  selector: 'app-report-edit',
  templateUrl: './report-edit.component.html',
  styleUrls: ['./report-edit.component.less']
})
export class ReportEditComponent implements OnInit {
  loading = false;
  formGroup = this.fb.group({
    name: ['', Validators.required],
    metrics_name: ['', Validators.required],
    crontab: ['', Validators.required],
    access_token: ['', Validators.required],
    secret: ['', Validators.required],
    dashboard: ['', Validators.required],
    administrator: [this.username, Validators.required],
    // sso_account: [this.commonService.username, Validators.required],
  });
  alarmData: AlarmInfo;
  rule : AlarmRule
  @Input() id: number;
  @Input() dashboard: string;
  @Input() dashboardName: string;

  constructor(
    private fb: FormBuilder,
    private commonService: CommonService,
    private messageService: NzMessageService,
    private alarmService: AlarmService
  ) { }

  ngOnInit(): void {
    this.formGroup.patchValue({dashboard: this.dashboard, metrics_name: this.dashboardName});
    if (this.id) {
      this.fetchDetail();
    }
  }

  get username() {
    return this.commonService.ldapName;
  }

  parseParams(item: AlarmInfo) {
    const {name, metrics_name, extras, metrics_type,rule} = item;
    const {access_token, crontab, secret, dashboard} = JSON.parse(extras) as ReporterExtras;
    this.rule = rule
    return {
      name, metrics_name, access_token, crontab, secret, dashboard
    }
  }

  toAlarm() {
    const {
      name, metrics_name, access_token, crontab, secret, dashboard, administrator
    } = this.formGroup.getRawValue();
    const alarm: AlarmParams = {
      name,
      metrics_name,
      metrics_dashboard_uri: `/dashboard/${dashboard}?name=${metrics_name}`,
      metrics_type: HELLO_DATA_PUSH,
      extras: JSON.stringify({
        access_token, crontab, secret, dashboard,
        sso_account: this.commonService.username,
        env: environment.mode
      }),
      rule:this.id ? this.rule : {
        "compare_offset": "listen_failed",
        "upper_bound": null,
        "lower_bound": 12,
        "silence_range_start_time": 0,
        "silence_range_end_time": 8
      },
      recipient: ['weiwenda'],
      administrator: administrator,
      notification: 11,
    }
    return alarm;
  }


  fetchDetail() {
    this.alarmService.getAlarm(this.id).subscribe(v => {
      const value = this.parseParams(v);
      this.dashboard = value.dashboard;
      this.dashboardName = value.metrics_name;
      this.formGroup.patchValue(value);
      this.loading = false;
    });
  }

  submit(cb?: (isSuccess: boolean) => void) {
    return validateForm(this.formGroup).subscribe(valid => {
      if (!valid) {
        cb && cb(false);
        return;
      }
      const params = this.toAlarm();
      const request = this.id ?
        this.alarmService.updateAlarm(this.id, params) :
        this.alarmService.createAlarm(params);
      request.subscribe(v => {
        if (v) {
          this.messageService.success(
            (this.id ? '修改规则成功' : '新建规则成功')
          );
          cb && cb(true);
        } else {
          cb && cb(false);
        }
      }, error => {
        this.messageService.error(
          (this.id ? '修改规则失败' : '新建规则失败')
        );
        cb && cb(false);
      });

    });
  }


  tokenBlur(ev) {
    const value = ev.target.value;
    if (/^http/.test(value)) {
      const access_token = getUrlQuery('access_token', value);
      if (access_token) {
        this.formGroup.patchValue({access_token})
      }
    }
  }
}
