import {Component, forwardRef, HostBinding, OnInit} from '@angular/core';
import {TimeOverride, TimeOverrideUnit} from "../../../interface/cohort";
import * as moment from 'moment';
import {NG_VALUE_ACCESSOR} from "@angular/forms";
import {TtI18nBase} from "../../i18n/tt-i18n.base";
import {I18nService} from "../../../core/services/i18n.service";
import {getButtonList, isEqualTimeOverride, isValidRelativeTimeOverride, TimeOverrideType} from "../common";
import {DeviceService} from "../../../core/services/device.service";

@Component({
  selector: 'app-date-pick-overlay',
  templateUrl: './date-pick-overlay.component.html',
  styleUrls: ['./date-pick-overlay.component.less'],
  providers: [
    {
      provide: NG_VALUE_ACCESSOR,
      useExisting: forwardRef(() => DatePickOverlayComponent),
      multi: true
    }
  ]
})
export class DatePickOverlayComponent extends TtI18nBase implements OnInit {

  inSelectStart = true;
  dateRange: Date[] = [];
  showTimePick = false;
  activeBtn: string;
  startOffset: number = 1;
  startUnit = 'day';
  startOffsetDirect = 'before';
  endOffset: number = 0;
  endUnit = 'day';
  endOffsetDirect = 'before';
  activeIndex = 0
  startType: TimeOverrideType = TimeOverrideType.Absolute;
  endType: TimeOverrideType = TimeOverrideType.Absolute;
  TimeOverrideType = TimeOverrideType;
  absoluteBtns = getButtonList().filter(i => i.type === TimeOverrideType.Absolute)
  relativeBtns = getButtonList().filter(i => i.type === TimeOverrideType.Relative)
  @HostBinding('class.is-mobile') get isMobile () {
    return this.deviceService.isMobile
  }
  constructor(
    protected i18nService: I18nService,
    private deviceService: DeviceService
  ) {
    super(i18nService)
  }

  ngOnInit(): void {
  }

  onChange = (value: TimeOverride) => {}
  onTouched = () => {}

  writeValue(value: TimeOverride): void {
    if (value) {
      const active = getButtonList().find(i => isEqualTimeOverride(i.value as TimeOverride, value));
      if (active) {
        this.clickButton(active)
      } else {
        if (value.start && value.end) {
          this.dateRange = [new Date(value.start), new Date(value.end)];
          this.activeIndex = TimeOverrideType.Absolute;
          this.activeBtn = '选择具体时间段'
          this.startType = 0
          this.endType = 0
        } else if (value.start_time_window && value.end_time_window) {
          this.startUnit = value.start_time_window;
          this.endUnit = value.end_time_window;
          this.startOffset = Math.abs(value.start_offset);
          this.endOffset = Math.abs(value.end_offset);
          this.startOffsetDirect = value.start_offset <= 0 ? 'before' : 'after';
          this.endOffsetDirect = value.end_offset <= 0 ? 'before' : 'after';
          this.activeIndex = TimeOverrideType.Relative;
          this.activeBtn = '设置动态时间段'
          this.startType = 1
          this.endType = 1
        }else if(value.start && value.end_time_window){
          this.dateRange[0] = new Date(value.start);
          this.endUnit = value.end_time_window;
          this.endOffset = Math.abs(value.end_offset);
          this.endOffsetDirect = value.end_offset <= 0 ? 'before' : 'after';
          this.activeIndex = 2
          this.activeBtn = ''
          this.startType = 0
          this.endType = 1
        }else if(value.start_time_window && value.end){
          this.dateRange[1] = new Date(value.end);
          this.startUnit = value.start_time_window;
          this.startOffset = Math.abs(value.start_offset);
          this.startOffsetDirect = value.start_offset <= 0 ? 'before' : 'after';
          this.activeIndex = 3
          this.activeBtn = ''
          this.startType = 1
          this.endType = 0
        }
      }
    } else {
      this.activeBtn = '';
      this.dateRange = [];
    }
  }

  registerOnChange(fn: (value: TimeOverride) => void): void {
    this.onChange = fn;
  }

  registerOnTouched(fn: () => void): void {
    this.onTouched = fn;
  }

  get valueText() {
    let time = this.getValues()
    if (!this.activeIndex) {
      return this.dateRange?.length ? this.dateRange.map(i => i ? moment(i).format('YYYY-MM-DD HH:mm:ss') : '').join(' ~ ') :
        this.i18nText('timeOverride.button.' + this.activeBtn);
    } else if (this.activeIndex === 1) {
      return typeof this.startOffset === 'number' || typeof this.startOffset === 'number' ?
        `${this.startOffset ?? ''} ${this.i18nText('timeOverride.unit.' + this.startUnit)} ${this.i18nText('timeOverride.unit.' + this.startOffsetDirect)}
           ~
           ${this.endOffset ?? ''} ${this.i18nText('timeOverride.unit.' + this.endUnit)} ${this.i18nText('timeOverride.unit.' + this.endOffsetDirect)}` :
        this.i18nText('timeOverride.button.' + this.activeBtn);
    }else if(this.activeIndex === 2){
        return `${moment(time.start).format('YYYY-MM-DD HH:mm:ss')} ~ ${this.endOffset ?? ''} ${this.i18nText('timeOverride.unit.' + this.endUnit)} ${this.i18nText('timeOverride.unit.' + this.endOffsetDirect)}`
     }else if(this.activeIndex === 3){
        return `${this.startOffset ?? ''} ${this.i18nText('timeOverride.unit.' + this.startUnit)} ${this.i18nText('timeOverride.unit.' + this.startOffsetDirect)} ~ ${moment(time.end).format('YYYY-MM-DD HH:mm:ss')}`
     }
  }

  clickButton(item) {
    if (this.activeBtn === item.name) {
      return;
    }
    this.startType = item.type > 0 ? this.TimeOverrideType.Relative : this.TimeOverrideType.Absolute
    this.endType = item.type > 0 ? this.TimeOverrideType.Relative : this.TimeOverrideType.Absolute
    this.activeIndex = item.type;
    this.activeBtn = item.name;
    if (item.value?.start_time_window) {
      this.startOffsetDirect = item.value.start_offset <= 0 ? 'before' : 'after';
      this.startUnit = item.value.start_time_window;
      this.startOffset = Math.abs(item.value.start_offset);
      this.endOffsetDirect = item.value.end_offset <= 0 ? 'before' : 'after';
      this.endUnit = item.value.end_time_window;
      this.endOffset = Math.abs(item.value.end_offset);
    } else if (item.value?.start) {
      this.dateRange = [new Date(item.value.start), new Date(item.value.end)]
    }
  }

  dateRangeChange() {
    this.activeBtn = '选择具体时间段'
  }
  relativeValueChange() {
    this.activeBtn = '设置动态时间段'
    if (this.endOffsetDirect === 'after' && this.endOffset <= 0) {
      this.endOffset = 1
    }
    if (this.startOffsetDirect === 'after' && this.startOffset <= 0) {
      this.startOffset = 1
    }

  }

  changeType(){
    if (this.startType === 0 && this.endType === 0) {
      this.activeIndex = 0
    }else if (this.startType === 1 && this.endType === 1){
      this.activeIndex = 1
    }else if(this.startType === 0 && this.endType === 1){
      this.activeIndex = 2
    }else if(this.startType === 1 && this.endType === 0){
      this.activeIndex = 3
    }
  }


  getValues() : TimeOverride{
    let time: TimeOverride = {}
    if (this.startType === this.TimeOverrideType.Absolute) {
      time.start =  this.dateRange[0]?.getTime()
    } else {
      (time.start_time_window as any) = this.startUnit as moment.unitOfTime.Diff;
      time.start_offset = (this.startOffsetDirect === 'before' ? -1 : 1) * this.startOffset;
      time.startOf = this.startUnit as TimeOverrideUnit;
    }

    if (this.endType === TimeOverrideType.Absolute) {
      time.end = this.dateRange[1]?.getTime();
    } else {
      (time.end_time_window as any) = this.endUnit as moment.unitOfTime.Diff;
      time.end_offset = (this.endOffsetDirect === 'before' ? -1 : 1) * this.endOffset;
      time.endOf = this.endUnit as TimeOverrideUnit;
    }

    return time
  }

  submit() {
    let time: TimeOverride;
    if (this.activeIndex === 0) {
      time = {
        start: this.dateRange[0]?.getTime(),
        end: this.dateRange[1]?.getTime()
      }
    } else if(this.activeIndex === 1) {
      time = {
        start_offset: this.startOffset * (this.startOffset > 0 && this.startOffsetDirect === 'before' ? -1 : 1),
        end_offset: this.endOffset * (this.endOffset > 0 && this.endOffsetDirect === 'before' ? -1 : 1),
        start_time_window: this.startUnit as TimeOverrideUnit,
        end_time_window: this.endUnit as TimeOverrideUnit
      }
      if (!isValidRelativeTimeOverride(time)) {
        if (isNaN(time.start_offset) || isNaN(time.end_offset)) {
          time = null
        } else {
          time = {
            start_offset: time.start_offset,
            end_offset: time.end_offset,
            start_time_window: time.start_time_window,
            end_time_window: time.end_time_window
          }
        }
      }
    }else if(this.activeIndex === 2){
      time = {
        start:this.dateRange[0]?.getTime(),
        end_offset :this.endOffset * (this.endOffset > 0 && this.endOffsetDirect === 'before' ? -1 : 1),
        end_time_window : this.endUnit as TimeOverrideUnit
      }
    }else{
      time = {
        start_offset: this.startOffset * (this.startOffset > 0 && this.startOffsetDirect === 'before' ? -1 : 1),
        start_time_window: this.startUnit as TimeOverrideUnit,
        end: this.dateRange[1]?.getTime()
      }
    }
    this.onChange(time);
    this.onTouched();
  }
}
