import {Component, Input, OnInit} from '@angular/core';
import {AlarmService} from '../alarm.service';
import {AlarmInfo, AlarmRecord} from '../alarm.type';
import {AlarmModalService} from "../alarm-modal.service";
import {CommonService} from "../../core/services/common.service";
import {ActivatedRoute} from "@angular/router";

@Component({
  selector: 'app-alarm-records',
  templateUrl: './alarm-records.component.html',
  styleUrls: ['./alarm-records.component.less']
})
export class AlarmRecordsComponent implements OnInit {

  recordsList: AlarmRecord[] = [];
  originalList: AlarmRecord[] = [];
  alarmInfo: AlarmInfo;
  loading = true;
  @Input() alarmId: number;
  searchParams = {
    keywords: '',
    date: ''
  }

  constructor(
    private activatedRoute: ActivatedRoute,
    private commonService: CommonService,
    private alarmService: AlarmService,
    private alarmModalService: AlarmModalService
  ) {
  }

  get username () {
    return this.commonService.ldapName;
  }

  ngOnInit() {
    if (this.activatedRoute.snapshot.queryParams.key) {
      this.searchParams.keywords = this.activatedRoute.snapshot.queryParams.key.trim();
    }
    this.getRecords();
    if (this.alarmId) {
      this.getAlarmInfo();
    }
  }

  filterData() {
    this.recordsList = this.originalList.filter(i => {
      const searchStr = this.alarmId ? i.label + i.diff_value :
        i.alarm.name + i.alarm.metrics_name + i.alarm.metrics_dashboard_uri + (i.alarm.recipient?.toString() || '');
      return (!this.searchParams.keywords.trim() ||
        searchStr.toLowerCase().includes(this.searchParams.keywords.trim().toLowerCase()))
        && (!this.searchParams.date || new Date(i.data_time).toDateString() === new Date(this.searchParams.date).toDateString())
    })
  }

  getRecords() {
    this.loading = true;
    this.alarmService.getAlarmRecords(this.alarmId).subscribe(v => {
      this.loading = false;
      this.originalList = this.alarmId ? v.filter(i => i.alarm.id === this.alarmId) : v;
      this.filterData()
    });
  }

  getAlarmInfo() {
    this.alarmService.getAlarm(this.alarmId).subscribe(v => {
      console.log(v)
      this.alarmInfo = v;
    });
  }

  getLocation(path) {
    return this.alarmService.getLocationName(path);
  }

  showAlarmModal(id) {
    this.alarmModalService.showAlarmFormModal({
      mode: "Edit",
      id
    }).subscribe()
  }


  decodeURIComponent(v) {
    return decodeURIComponent(v)
  }


  getExplorePath(item: AlarmInfo) {
    return this.alarmService.getExplorePath(item);
  }
}
