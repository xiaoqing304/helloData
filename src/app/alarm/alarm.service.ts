import {Injectable} from '@angular/core';
import {AlarmInfo, AlarmParams, AlarmRecord, HELLO_DATA, ScheduleRecord} from './alarm.type';
import {HttpClient} from '@angular/common/http';
import {Observable, of} from 'rxjs';
import {map} from "rxjs/operators";
import {CommonService} from "../core/services/common.service";

const ALARM_PATH = '/argosdata/v1/alarms';
const ALARM_RECORDS = ALARM_PATH + '/records';

const SCHEDULE_INFO = '/dashboard/schedule_instances';

@Injectable({
  providedIn: 'root'
})
export class AlarmService {

  currentAlarmRecords: AlarmRecord[] = [];

  constructor(
    private http: HttpClient,
    private commonService: CommonService
  ) {
    this.refreshRecords();
  }

  getScheduleList(start: number, end: number): Observable<ScheduleRecord[]> {
    return this.http.get<{
      creator: string;
      status: 0 | 1;
      dashboard_name: string;
      dashboard_id: string;
      start_time: number;
      end_time: number;
    }[]>(SCHEDULE_INFO, {params: {start: String(start), end:  String(end),}})
      .pipe(map((v) => {
        return v.map(({status, creator, dashboard_id, dashboard_name, end_time, start_time}) => ({
          status,
          start: start_time,
          end: end_time,
          name: dashboard_name,
          id: dashboard_id,
          creator
        } as ScheduleRecord))
      }))
  }

  getAlarmList(): Observable<AlarmInfo[]> {
    return this.http.get<AlarmInfo[]>(ALARM_PATH)
      // .pipe(map(i => i.filter(ii => ii.metrics_type.startsWith('thor'))));
  }

  createAlarm(alarm) {
    return this.http.post(ALARM_PATH, alarm);
  }

  getAlarm(id: number): Observable<AlarmInfo> {
    return this.http.get<AlarmInfo>(ALARM_PATH + '/' + id);
  }

  updateAlarm(id: number, data) {
    return this.http.put(ALARM_PATH + '/' + id, data);
  }

  deleteAlarm(id: number) {
    return this.http.delete(ALARM_PATH + '/' + id);
  }

  getAlarmRecords(id?: number): Observable<AlarmRecord[]> {
    return this.http.get<AlarmRecord[]>(id ? `${ALARM_PATH}/${id}/records` : ALARM_RECORDS)
      .pipe(map(v => v.filter(i => i.alarm.metrics_type.startsWith(HELLO_DATA))));
  }

  refreshRecords() {
    this.getAlarmRecords().subscribe(v => {
      this.currentAlarmRecords = v;
    });
  }

  getRecords(data: { chartId: string, dashboardId: string }) {
    const today = new Date().toDateString();
    return this.currentAlarmRecords.filter(i =>
      i.alarm.extras.includes(data.chartId)
      && i.alarm.extras.includes(data.dashboardId)
      && new Date(i.time).toDateString() === today);
  }

  hasAlarm(data: { chartId: string, dashboardId: string }) {
    const today = new Date().toDateString();
    return this.currentAlarmRecords.some(i =>
      i.alarm.extras.includes(data.chartId)
      && i.alarm.extras.includes(data.dashboardId)
      && new Date(i.time).toDateString() === today);
  }

  getUsers(keywords: string) {
    return this.commonService.getUsers(keywords);
  }

  getLocationName(path: string) {
    return decodeURIComponent(path?.match(/(\?|&)name=(.*?)(&|$)/)?.[2]);
  }

  getExplorePath(alarm: AlarmInfo) {
    try {
      const extras = JSON.parse(alarm.extras);
      return '/analysis/explore?dashboard_id=' + extras.dashboard + '&chart_id=' + extras.chart + '&type=dashboard';
    } catch (e) {
      console.error(e);
      return ''
    }
  }

  subscribeAlarm(id) {
    return this.http.get(ALARM_PATH + '/' + id + '/event/follow')
  }

  unSubscribeAlarm(id) {
    return this.http.get(ALARM_PATH + '/' + id + '/event/unfollow')
  }

  changeStatus(id, status) {
    if (status) {
      return this.http.get(ALARM_PATH + '/' + id + '/event/on')
    } else {
      return this.http.get(ALARM_PATH + '/' + id + '/event/off')
    }
  }

}
