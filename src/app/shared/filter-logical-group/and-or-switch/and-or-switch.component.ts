import {Component, forwardRef, Input, OnInit} from '@angular/core';
import {NG_VALUE_ACCESSOR} from "@angular/forms";
import {InputBoolean} from "ng-zorro-antd";

@Component({
  selector: 'app-and-or-switch',
  templateUrl: './and-or-switch.component.html',
  styleUrls: ['./and-or-switch.component.less'],
  providers: [
    {
      provide: NG_VALUE_ACCESSOR,
      useExisting: forwardRef(() => AndOrSwitchComponent),
      multi: true
    }
  ]
})
export class AndOrSwitchComponent implements OnInit {

  @Input() size: 'small' | 'large' | 'default' = 'small'
  @Input() @InputBoolean() disabled: boolean;
  value: string;
  constructor() { }
  onChange = (value: string) => {}
  onTouched = () => {}

  writeValue(v: string): void {
    this.value = v || 'and';
  }

  registerOnChange(fn: (value: string) => void): void {
    this.onChange = fn;
  }

  registerOnTouched(fn: () => void): void {
    this.onTouched = fn;
  }
  ngOnInit(): void {
  }

  change() {
    if (this.disabled) {
      return;
    }
    this.value = this.value === 'or' ? 'and' : 'or';
    this.onChange(this.value);
    this.onTouched();
  }

}
