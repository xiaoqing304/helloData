import {Component, EventEmitter, forwardRef, HostBinding, Input, OnInit, Output} from '@angular/core';
import * as moment from "moment";
import {InputBoolean} from "ng-zorro-antd";
import {unitOfTime} from "moment";
import {NG_VALUE_ACCESSOR} from "@angular/forms";
import {DeviceService} from "../../../core/services/device.service";

@Component({
  selector: 'app-calendar',
  templateUrl: './calendar.component.html',
  styleUrls: ['./calendar.component.less'],
  providers: [
    {
      provide: NG_VALUE_ACCESSOR,
      useExisting: forwardRef(() => CalendarComponent),
      multi: true
    }
  ]
})
export class CalendarComponent implements OnInit {

  private iDate: Date = new Date();
  @Input() @InputBoolean() isRange: boolean = false;
  @Input() set initDate(v: Date){
    if (v && !this.equalDate(v, this.iDate, 'm')) {
      this.iDate = v;
      this.initVisibleDateList(v)
    }
  }
  @Output() basePointerChange = new EventEmitter<Date>()
  @Output() hoverPointerChange = new EventEmitter<Date>()
  activeDate: Date;
  activeRange: Date[] = [];
  visibleType: 'day' | 'month' | 'year' = 'day';
  dayList: Date[] = [];
  monthList: Date[] = [];
  yearList: Date[] = [];
  currentMonth: Date;
  weekdayHeader = ['一', '二', '三', '四', '五', '六', '日'];
  hoverPointer: Date;
  basePointer: Date;

  @HostBinding('class.is-mobile') get isMobile () {
    return this.deviceService.isMobile
  }
  constructor(
    private deviceService: DeviceService
  ) {
    this.initVisibleDateList(this.iDate)
  }

  ngOnInit(): void {
  }

  onChange = (value: Date | Date[]) => {}
  onTouched = () => {}

  writeValue(value: Date | Date[]): void {
    if (this.isRange) {
      this.activeRange = value as Date[]
    } else {
      this.activeDate = value as Date
    }
  }

  registerOnChange(fn: (value: Date | Date[]) => void): void {
    this.onChange = fn;
  }

  registerOnTouched(fn: () => void): void {
    this.onTouched = fn;
  }

  initVisibleDateList(date: Date) {
    this.changeDayList(date);
    this.changeMonthList(date);
    this.changeYearList(date)
  }

  changeYearList(date: Date) {
    const start = moment(date).startOf('year').subtract(6, 'year');
    this.yearList = [...Array(12)].map((_, i) => start.add(i ? 1 : 0, "year").toDate())
  }

  changeMonthList(date: Date) {
    const start = moment(date).startOf('year');
    this.monthList = [...Array(12)].map((_, i) => start.add(i ? 1 : 0, "month").toDate())
  }

  changeDayList(date: Date) {
    this.currentMonth = date;
    const dayIdx = (moment(date).startOf('month').get('day') + 6) % 7;
    const start = moment(date).startOf('month').subtract(dayIdx, 'day');
    this.dayList = [...Array(7 * 6)].map((_, i) => start.add(i ? 1 : 0, "day").toDate())
  }

  isToday(item: Date) {
    return this.equalDate(new Date(), item)
  }

  isActive(date: Date, granularity: unitOfTime.StartOf = 'day') {
    if (this.isRange) {
      return this.activeRange?.some(i => this.equalDate(i, date, granularity))
    } else {
      return this.equalDate(this.activeDate, date, granularity);
    }
  }

  equalDate(a: Date, b: Date, granularity: unitOfTime.StartOf = 'day') {
    return a && b && moment(a).isSame(moment(b), granularity)
  }

  nextMonth() {
    this.changeDayList(moment(this.currentMonth).add(1, 'month').toDate())
  }

  prevMonth() {
    this.changeDayList(moment(this.currentMonth).subtract(1, 'month').toDate())
  }

  nextYear() {
    this.changeDayList(moment(this.currentMonth).add(1, 'year').toDate())
    this.changeYearList(this.currentMonth);
  }

  prevYear() {
    this.changeDayList(moment(this.currentMonth).subtract(1, 'year').toDate())
    this.changeYearList(this.currentMonth);
  }

  nextYearRange() {
    this.changeYearList(moment(this.yearList[0]).add(18, 'year').toDate())
  }

  prevYearRange() {
    this.changeYearList(moment(this.yearList[0]).subtract(6, 'year').toDate())
  }

  pickYear(date: Date) {
    this.changeMonthList(date);
    this.changeYearList(date);
    this.visibleType = 'month';
  }

  pickMonth(date: Date) {
    this.changeDayList(date);
    this.visibleType = 'day';
  }

  pickDate(date: Date) {
    if (this.isRange) {
      if (!this.activeRange?.length || this.activeRange?.length === 2) {
        this.activeRange = [date];
        this.basePointer = date;
        this.basePointerChange.emit(date);
      } else {
        if (this.activeRange[0].getTime() > date.getTime()) {
          this.activeRange.unshift(date)
        } else {
          this.activeRange.push(date)
        }
        this.basePointer = null;
        this.basePointerChange.emit(null);
      }
      this.onChange(this.activeRange)
      this.onTouched()
    } else {
      this.activeDate = date;
      this.onChange(date)
      this.onTouched()
      if (date.getMonth() !== this.currentMonth.getMonth()) {
        this.changeDayList(date);
      }
    }
  }

  inHoverRange(date: Date): boolean {
    if (!this.basePointer || !this.hoverPointer) {
      return false;
    }
    return inRange(date.getTime(), this.basePointer.getTime(), this.hoverPointer.getTime());
  }

  inActiveRange(date: Date): boolean {
    return date.getTime() >= this.activeRange?.[0]?.getTime() && date.getTime() <= this.activeRange?.[1]?.getTime()
  }

  mouseEnter(date: Date) {
    this.hoverPointer = date;
    this.hoverPointerChange.emit(date);
  }

  mouseLeave(date) {
    this.hoverPointer = null;
    this.hoverPointerChange.emit(null);
  }

}

function inRange(n, a, b) {
  return !(n < a && n < b || n > a && n > b)
}
