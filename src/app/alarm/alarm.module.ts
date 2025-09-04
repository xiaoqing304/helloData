import { NgModule } from '@angular/core';
import { CommonModule } from '@angular/common';
import { AlarmEditComponent } from './alarm-edit/alarm-edit.component';
import { AlarmListComponent } from './alarm-list/alarm-list.component';
import { AlarmRecordsComponent } from './alarm-records/alarm-records.component';
import {SharedModule} from '../shared/shared.module';
import {ReactiveFormsModule} from '@angular/forms';
import { StatusSwitchComponent } from './alarm-list/status-switch/status-switch.component';
import { ReportEditComponent } from './report-edit/report-edit.component';
import { ScheduleChartComponent } from './schedule-chart/schedule-chart.component';
import { ReportScheduleInfoComponent } from './report-schedule-info/report-schedule-info.component';

@NgModule({
  declarations: [AlarmEditComponent, AlarmListComponent, AlarmRecordsComponent, StatusSwitchComponent, ReportEditComponent, ScheduleChartComponent, ReportScheduleInfoComponent],
  imports: [
    CommonModule,
    SharedModule,
    ReactiveFormsModule,
  ],
  exports: [
    AlarmEditComponent, AlarmListComponent, AlarmRecordsComponent, ReportScheduleInfoComponent, ScheduleChartComponent
  ],
  entryComponents: [
    AlarmEditComponent,
    AlarmRecordsComponent,
  ]
})
export class AlarmModule { }
