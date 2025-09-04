import {Component, OnInit} from '@angular/core';
import {ScheduleRecord} from "../alarm.type";
import {AlarmService} from "../alarm.service";
import {dateMoment} from "../../shared/tt-chart/chart/utils";

@Component({
  selector: 'app-report-schedule-info',
  templateUrl: './report-schedule-info.component.html',
  styleUrls: ['./report-schedule-info.component.less']
})
export class ReportScheduleInfoComponent implements OnInit {

  loading = false;
  data: ScheduleRecord[] = [];
  dateRange = [dateMoment().startOf('month').startOf('week').toDate(), dateMoment().toDate()]

  constructor(
    private alarmService: AlarmService
  ) {
  }

  ngOnInit(): void {
    this.getData();
  }

  getData() {
    this.loading = true;
    this.alarmService.getScheduleList(this.dateRange[0].getTime(), this.dateRange[1].getTime())
      .subscribe(v => {
        this.loading = false;
        this.data = v || [];
      }, e => {
        this.loading = false;
      });
  }

}
