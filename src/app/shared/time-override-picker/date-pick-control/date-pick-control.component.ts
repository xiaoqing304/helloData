import {Component, forwardRef, HostBinding, Input, OnInit, ViewChild} from '@angular/core';
import {InputBoolean} from "ng-zorro-antd";
import {CalendarComponent} from "../calendar/calendar.component";
import * as moment from "moment";
import {NG_VALUE_ACCESSOR} from "@angular/forms";
import {unitOfTime} from "moment";
import {DeviceService} from "../../../core/services/device.service";

@Component({
  selector: 'app-date-pick-control',
  templateUrl: './date-pick-control.component.html',
  styleUrls: ['./date-pick-control.component.less'],
  providers: [
    {
      provide: NG_VALUE_ACCESSOR,
      useExisting: forwardRef(() => DatePickControlComponent),
      multi: true
    }
  ]
})
export class DatePickControlComponent implements OnInit {

  lastMonth = moment().subtract(1, 'month').toDate();
  curMonth = new Date();
  value: Date | Date[];
  @Input() @InputBoolean() isRange: boolean = true;

  @HostBinding('class.is-mobile') get isMobile () {
    return this.deviceService.isMobile
  }
  constructor(
    private deviceService: DeviceService
  ) { }

  onChange = (value: Date | Date[]) => {}
  onTouched = () => {}

  writeValue(value: Date | Date[]): void {
    if (this.isRange) {
      this.value = value || [];
      const [start, end] = this.value as Date[];
      if (end && !this.equalDate(end, this.curMonth, 'm')) {
        this.curMonth = end
      }
      if (start && !this.equalDate(start, end, 'm')) {
        this.lastMonth = start
      }
    } else {
      this.value = value;
      this.curMonth = value as Date;
    }
  }

  registerOnChange(fn: (value: Date | Date[]) => void): void {
    this.onChange = fn;
  }

  registerOnTouched(fn: () => void): void {
    this.onTouched = fn;
  }
  ngOnInit(): void {
  }

  valueChange(value: Date | Date[]) {
    setTimeout(() => this.onChange(this.value));
    if (this.isRange) {
      const [start, end] =  this.value as Date[];
      if (start && end) {
        this.lastMonth = start;
        this.curMonth = end;
      }
    }
  }

  equalDate(a: Date, b: Date, granularity: unitOfTime.StartOf = 'day') {
    return a && b && moment(a).isSame(moment(b), granularity)
  }
}
