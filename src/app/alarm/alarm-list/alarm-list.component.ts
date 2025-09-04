import {Component, OnInit} from '@angular/core';
import {AlarmExtras, AlarmInfo, AlarmStatus, HELLO_DATA} from '../alarm.type';
import {AlarmService} from '../alarm.service';
import {NzMessageService} from 'ng-zorro-antd';
import {AlarmModalService} from '../alarm-modal.service';
import {CommonService} from "../../core/services/common.service";
import {TtI18nBase} from "../../shared/i18n/tt-i18n.base";
import {I18nService} from "../../core/services/i18n.service";
import {ActivatedRoute} from "@angular/router";

@Component({
  selector: 'app-alarm-list',
  templateUrl: './alarm-list.component.html',
  styleUrls: ['./alarm-list.component.less']
})
export class AlarmListComponent extends TtI18nBase implements OnInit {

  originalList: AlarmInfo[] = [];
  alarmList: AlarmInfo[] = [];
  AlarmStatus = AlarmStatus;
  loading = true;
  searchParams = {
    status: null,
    owner: null,
    keywords: ''
  }

  constructor(
    private activatedRoute: ActivatedRoute,
    private usersService: CommonService,
    private messageService: NzMessageService,
    private alarmService: AlarmService,
    private alarmModalService: AlarmModalService,
    protected i18nService: I18nService
  ) {
    super(i18nService)
  }

  get isSuper() {
    return this.usersService.isSuperman();
  }

  get username() {
    return this.usersService.ldapName;
  }

  ngOnInit() {
    if (this.activatedRoute.snapshot.queryParams.key) {
      this.searchParams.keywords = this.activatedRoute.snapshot.queryParams.key.trim();
    }
    this.fetchAlarmList();
  }

  filterData() {
    this.alarmList = this.originalList.filter(i => {
      const searchStr = i.name + i.metrics_name + i.metrics_dashboard_uri + (i.recipient?.toString() || '');
      return (this.searchParams.status === '' || this.searchParams.status === undefined
        || this.searchParams.status === null || i.status === this.searchParams.status)
        && (this.searchParams.owner !== 'my' || i.administrator === this.username)
        && (!this.searchParams.keywords.trim() || searchStr.toLowerCase().includes(this.searchParams.keywords.trim().toLowerCase()))
    })
  }

  fetchAlarmList(updateId?: number) {
    this.loading = true;
    this.alarmService.getAlarmList().subscribe(v => {
      this.loading = false;
      if (updateId) {
        const origin = this.originalList.find(i => i.id === updateId);
        const newChanged = v.find(i => i.id === updateId);
        if (origin && newChanged) {
          Object.assign(origin, newChanged);
        }
      } else {
        this.originalList = v;
      }
      this.filterData()
    });
  }

  getRuleDesc(data: AlarmInfo) {
    try {
      const {extras, rule} = data;
      const {compare_desc, unit, metric_type} = JSON.parse(extras) as AlarmExtras;
      const {upper_bound, lower_bound} = rule;
      let str: string = '';
      if (compare_desc) {
        str = `比${compare_desc} ${metric_type === 'compare_percent' ? 'percent' : ''}`
      } else {
        str = '比当前指标'
      }
      if (upper_bound && lower_bound) {
        str += upper_bound === -lower_bound ? `波动范围超过 +-${this.getValueDesc(upper_bound, unit)}` :
          ` 波动范围 >= ${this.getValueDesc(lower_bound, unit)}, <= ${this.getValueDesc(upper_bound, unit)}`;
      } else if (upper_bound) {
        str += ` <= ${this.getValueDesc(upper_bound, unit)}`;
      } else {
        str += ` >= ${this.getValueDesc(lower_bound, unit)}`;
      }
      return str
    } catch (e) {
      return ''
    }
  }

  getValueDesc(val, unit: string) {
    return unit === 'percent' ? val * 100 + '%' : val
  }

  getLocationName(path: string) {
    return this.alarmService.getLocationName(path);
  }

  edit(item: AlarmInfo) {
    if (item.metrics_type === HELLO_DATA) {
      this.alarmModalService.showAlarmFormModal({
        mode: 'Edit',
        id: item.id
      }).subscribe(v => {
        console.log(v)
        if (v.status === 'SUCCESS') {
          this.fetchAlarmList();
        }
      });
    } else {
      this.alarmModalService.showReporterFormModal({
        id: item.id
      }).subscribe(v => {
        console.log(v)
        if (v.status === 'SUCCESS') {
          this.fetchAlarmList();
        }
      });
    }

  }

  delete(item: AlarmInfo) {
    this.alarmService.deleteAlarm(item.id).subscribe(v => {
      this.messageService.success(this.i18nText('message.delete.success') || '删除成功');
      this.fetchAlarmList();
    }, error => {
      this.messageService.error(this.i18nText('message.delete.failed') || '删除失败');
    });
  }

  showRecords(item: AlarmInfo) {
    this.alarmModalService.showRecordsModal(item.id).subscribe()
  }

  getExplorePath(item: AlarmInfo) {
    return this.alarmService.getExplorePath(item);
  }

  decodeURIComponent(v) {
    return decodeURIComponent(v)
  }

  unSubscribeAlarm (id) {
    this.alarmService.unSubscribeAlarm(id).subscribe(() => {
      this.fetchAlarmList(id);
    })
  }
  subscribeAlarm(id) {
    this.alarmService.subscribeAlarm(id).subscribe(() => {
      this.fetchAlarmList(id);
    })
  }
}
