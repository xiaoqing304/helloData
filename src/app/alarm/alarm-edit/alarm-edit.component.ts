import {Component, Input, OnInit, ViewChild} from '@angular/core';
import {FormArray, FormBuilder, FormControl, FormGroup, FormGroupDirective, Validators} from '@angular/forms';
import {AlarmService} from '../alarm.service';
import {validateForm} from '../../shared/utils/form';
import {AlarmExtras, AlarmInfo, HELLO_DATA} from '../alarm.type';
import {CommonService} from "../../core/services/common.service";
import {NzMessageService} from "ng-zorro-antd";
import {BehaviorSubject, Observable, Subject} from "rxjs";
import {debounceTime, distinctUntilChanged, filter, switchMap} from "rxjs/operators";
import {formatDotNumber} from "../../shared/utils/unit";
import {DashboardService} from "../../core/services/dashboard.service";
import {getAutoTimeWindow} from "../../shared/utils/date";
import {TtI18nBase} from "../../shared/i18n/tt-i18n.base";
import {I18nService} from "../../core/services/i18n.service";
import {environment} from "../../../environments/environment";

@Component({
  selector: 'app-alarm-edit',
  templateUrl: './alarm-edit.component.html',
  styleUrls: ['./alarm-edit.component.less']
})
export class AlarmEditComponent extends TtI18nBase implements OnInit {

  @Input() id: number;
  @Input() mode: 'New' | 'Edit' | 'Copy' = 'New';

  @Input() metricName: string;
  @Input() metricLocation: string;
  @Input() query: any;
  @Input() compareOptions: { label: string, value: string }[] = [{label: '当前指标', value: 'compare_original'}];

  type = HELLO_DATA;
  formGroup: FormGroup;
  rules: any[] = []
  loading = true;

  @ViewChild(FormGroupDirective, {static: false}) formEl: FormGroupDirective;

  constructor(
    private fb: FormBuilder,
    private messageService: NzMessageService,
    private usersService: CommonService,
    private dashboardService: DashboardService,
    private alarmService: AlarmService,
    protected i18nService: I18nService
  ) {
    super(i18nService)
  }

  get username() {
    return this.usersService.ldapName;
  }

  ngOnInit() {
    this.initFormGroup();
    if (this.id) {
      this.fetchAlarmDetail();
    } else {
      this.updateTimeWindow()
      this.loading = false;
    }
  }

  fetchAlarmDetail() {
    this.alarmService.getAlarm(this.id).subscribe(v => {
      const value = this.parseParams(v);
      if (this.mode === 'Copy') {
        v.administrator = this.username;
      }
      this.formGroup.patchValue(value);
      setTimeout(() => {
        this.formGroup.patchValue(value);
        this.updateTimeWindow();
      })
      this.loading = false;
    });
  }

  updateTimeWindow() {
    const extras = this.formGroup.get('extras').value as AlarmExtras;
    const {dashboard, chart} = extras || {};
    this.dashboardService.getChartInfo(dashboard, chart).subscribe(v => {
      let timeWindow = v?.query_params?.drill_state?.time_window;
      if (!timeWindow || timeWindow === 'auto') {
        const start = v?.query_params?.drill_state?.start?.time;
        const end = v?.query_params?.drill_state?.end?.time;
        if (start && end) {
          timeWindow = getAutoTimeWindow(start, end)
        }
      } else {
        timeWindow = parseInt('' + timeWindow);
      }
      if (typeof timeWindow === 'number' && timeWindow > 0) {
        this.formGroup.patchValue({update_interval: timeWindow});
      }
    })
  }

  initFormGroup() {
    const rule = this.fb.group({
      dims: ['compare_original', Validators.required],
      compare: ['fixed', Validators.required],
      operator: ['>', Validators.required],
      number: [null, Validators.required],
      unit: ['number', Validators.required],
      others: [null]
    });
    rule.get('dims').valueChanges.pipe(distinctUntilChanged()).subscribe(v => {
      rule.patchValue({
        unit: v === 'compare_percent' ? 'percent' : 'number',
        operator: v !== 'compare_original' ? 'abs' : '>'
      })
    })
    this.formGroup = this.fb.group({
      name: ['', Validators.required], // todo 重复校验
      id: [this.id],
      tsp_id: [],
      status: [],
      description: [],
      creator: [],
      metrics_name: [this.metricName],
      metrics_dashboard_uri: [this.metricLocation],
      metrics_type: [this.type],
      extras: [this.query],
      rules: this.fb.array([
        rule
      ]),
      update_interval: [],
      recipient: [[this.username], Validators.required],
      administrator: [this.username, Validators.required],
      methods: this.fb.group({
        view: [true],
        email: [true],
        ding: [true],
        msg: [false],
        phone: [false],
      }),
      crazyNight: [false]
    });
    this.rules = (<FormArray>this.formGroup.get('rules')).controls;
  }

  submit(cb?: (isSuccess: boolean) => void) {
    return validateForm(this.formGroup).subscribe(valid => {
      if (!valid) {
        cb && cb(false);
        return;
      }
      const params = this.formatParams();
      const request = this.mode === 'Edit' ?
        this.alarmService.updateAlarm(this.id, params) :
        this.alarmService.createAlarm(params);
      request.subscribe(v => {
        this.messageService.success(
          this.i18nText(`alarm.message.success.${this.mode}`) ||
          (this.mode === 'Edit' ? '修改规则成功' : '新建规则成功')
        );
        cb && cb(true);
      }, error => {
        this.messageService.error(
          this.i18nText(`alarm.message.failed.${this.mode}`) ||
          (this.mode === 'Edit' ? '修改规则失败' : '新建规则失败')
        );
        cb && cb(false);
      });

    });
  }

  parseParams(v: AlarmInfo) {
    try {
      const extras = JSON.parse(v.extras) as AlarmExtras;
      this.compareOptions = [
        {label: '当前指标', value: 'compare_original'},
        ...(extras.has_compare ? [
          {label: `${extras.compare_desc} 百分比`, value: 'compare_percent'},
          {label: `${extras.compare_desc} 差值`, value: 'compare_diff'},
        ] : [])
      ]
      return {
        ...v,
        extras,
        crazyNight: !(v.rule.silence_range_end_time === 8 && v.rule.silence_range_start_time === 0),
        rules: [
          this.parseRule(v.rule, extras.metric_type, extras.unit)
        ],
        methods: this.parseNotification(v.notification)
      };
    } catch (e) {
      console.error(e)
      return {}
    }
  }

  formatParams() {
    const rawValue = this.formGroup.getRawValue();
    const {name, metrics_name, metrics_dashboard_uri,
      metrics_type, extras, rules, recipient, administrator, methods,
      update_interval, crazyNight, ...others} = rawValue;
    const extrasParam: AlarmExtras = {
      ...extras,
      metric_type: rules[0].dims,
      unit: rules[0].unit,
      env: environment.mode
    };
    const params = {
      ...(this.mode === 'Edit' ? others : {}),
      name,
      metrics_name,
      metrics_dashboard_uri,
      metrics_type,
      extras: JSON.stringify(extrasParam),
      rule: this.formatRule(rules[0], crazyNight),
      recipient,
      administrator,
      update_interval,
      description: this.createDescription(rules[0]),
      notification: this.formatNotification(methods)
    };
    return params;
  }

  createDescription (rule) {
    let str = this.compareOptions.find(i => i.value === rule.dims).label
    switch (rule.operator) {
      case 'abs':
        str += '上下波动范围超过(>=)'
        break;
      case '>':
        str += '超过(>=)'
        break;
      case '<':
        str += '低于(<=)'
        break
    }
    str += ' ' + formatDotNumber(rule.number) + (rule.unit === 'percent' ? '%' : '')
    return str
  }

  formatRule(rule, crazyNight) {
    const value = this.formatRuleValue(rule);
    return {
      ...(rule.others || {}),
      compare_offset: rule.operator === 'abs' ? 'abs-fixed' : 'fixed',
      upper_bound: rule.operator === 'abs' ? null : rule.operator === '<' ? value : null,
      lower_bound: rule.operator === 'abs' ? value : rule.operator === '>' ? value : null,
      silence_range_start_time: !crazyNight ? 0 : null,
      silence_range_end_time: !crazyNight ? 8 : null,
    };
  }

  parseRule(ruleParam, type, unit) {
    const {compare_offset, upper_bound, lower_bound, ...others} = ruleParam;
    const v = parseFloat(upper_bound || lower_bound);
    let operator = upper_bound ? '<' : '>'
    if (/^abs-/.test(compare_offset)) {
      operator = 'abs'
    }
    return {
      others,
      compare: compare_offset,
      operator,
      unit: unit || 'number',
      number: unit === 'percent' ? v * 100 : v ,
      dims: type
    };
  }

  formatRuleValue(rule) {
    return rule.unit === 'number' ? rule.number : rule.number / 100;
  }

  formatNotification(methods) {
    const {phone, msg, ding, email} = methods;
    return +('' + +phone + +msg + +ding + +email);
  }

  parseNotification(notification: number) {
    const [phone, msg, ding, email] = String(notification).padStart(4, '0').split('').map(i => !!+i);
    return {phone, msg, ding, email};
  }

  getLocationName(path: string) {
    return this.alarmService.getLocationName(path);
  }

  parserPercent = (value: string) => value.replace(' %', '').replace(',', '');
  formatterPercent = (value: number) => value === null || value === undefined ? '' : `${formatDotNumber(value)} %`;
  defaultFormatter = (value: number) => formatDotNumber(value);
  defaultParser = (value: string) => value.replace(',', '');
}
