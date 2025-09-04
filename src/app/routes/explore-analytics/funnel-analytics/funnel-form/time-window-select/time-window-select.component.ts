import {Component, forwardRef, Input, OnInit} from '@angular/core';
import {generateCascader, getTimeDict, getTimeWindow, getTimeZh} from "../../../../../shared/utils/dictionary";
import {ControlValueAccessor, NG_VALUE_ACCESSOR} from "@angular/forms";
import {InputBoolean} from "ng-zorro-antd";

interface TimeVal {
  time: number;
  desc: (string | number)[]
}

@Component({
  selector: 'app-time-window-select',
  templateUrl: './time-window-select.component.html',
  styleUrls: ['./time-window-select.component.less'],
  providers: [
    {
      provide: NG_VALUE_ACCESSOR,
      useExisting: forwardRef(() => TimeWindowSelectComponent),
      multi: true
    }
  ]
})
export class TimeWindowSelectComponent implements OnInit, ControlValueAccessor {

  @Input() @InputBoolean() disabled;
  timeWindowOptions = generateCascader(getTimeWindow(['auto', 'off']), getTimeZh())
  dict = getTimeDict();
  value: TimeVal;
  cascaderValue: any[] = []
  constructor() { }

  ngOnInit(): void {
  }


  onChange = (value: TimeVal) => {}
  onTouched = () => {}

  writeValue(value: TimeVal): void {
    this.value = value;
    this.fixValues();
  }

  registerOnChange(fn: (value: TimeVal) => void): void {
    this.onChange = fn;
  }

  registerOnTouched(fn: () => void): void {
    this.onTouched = fn;
  }

  setDisabledState(isDisabled: boolean) {
    this.disabled = isDisabled;
  }


  fixValues() {
    if (!this.value) {
      this.cascaderValue = []
    } else {
      for (let i = this.timeWindowOptions.length - 1; i >= 0; i--) {
        const k = this.timeWindowOptions[i].value;
        const n = this.value.time / this.dict[k];
        if ((n | 0) === n) {
          this.cascaderValue = [k, n];
          return;
        }
      }
    }
  }

  valueChange() {
    const value = this.cascaderValue || [];
    if (value[0]) {
      const time = this.dict[value[0]] * (value[1] || 0);
      this.onChange({time, desc: value})
    } else {
      this.onChange(null);
    }
  }
}
