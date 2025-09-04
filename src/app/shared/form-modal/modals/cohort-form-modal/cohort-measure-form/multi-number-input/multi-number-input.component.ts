import {Component, forwardRef, Input, OnInit, TemplateRef} from '@angular/core';
import {InputBoolean} from "ng-zorro-antd";
import {NG_VALUE_ACCESSOR} from "@angular/forms";
import {type} from "os";

@Component({
  selector: 'app-multi-number-input',
  templateUrl: './multi-number-input.component.html',
  styleUrls: ['./multi-number-input.component.less'],
  providers: [
    {
      provide: NG_VALUE_ACCESSOR,
      useExisting: forwardRef(() => MultiNumberInputComponent),
      multi: true
    }
  ]
})
export class MultiNumberInputComponent implements OnInit {
  private isMulti: boolean;
  @Input() @InputBoolean() set multi(v) {
    if (this.isMulti !== v) {
      this.isMulti = v;
      if (v) {
        this.value = null;
      } else {
        if (this.values.length) {
          this.value = this.values[0];
          this.values = [this.value];
          this.onChange(this.values);
        }
      }
    }
  } get multi() {
    return this.isMulti;
  };
  @Input() @InputBoolean() showClear: boolean
  @Input() contentTemplate: TemplateRef<any>;
  @Input() placeHolder: string = '请输入数字';
  @Input() width: string = 'auto'
  value: number;
  values: number[] = [];
  constructor() { }

  ngOnInit(): void {
  }

  onChange = (value: number[]) => {}
  onTouched = () => {}

  writeValue(values: number[]): void {
    if (!this.multi) {
      this.value = values?.[0];
      this.values = values || [];
    } else if (values?.length > 1 && this.value === values[values.length - 1]) {
      this.values = values.slice(0, values.length - 1)
      this.value = values[values.length - 1];
    } else {
      this.values = values || [];
      this.value = null;
    }
  }

  registerOnChange(fn: (value: number[]) => void): void {
    this.onChange = fn;
  }

  registerOnTouched(fn: () => void): void {
    this.onTouched = fn;
  }

  inputChange() {
    if (!this.multi) {
      this.values = typeof this.value === 'number' ? [this.value] : [];
      this.onChange([this.value])
    }
    this.onTouched();
  }

  onEnter(ev) {
    ev.preventDefault()
    if (this.multi && typeof this.value === 'number') {
      this.values.push(this.value)
      this.value = null;
      this.onChange(this.values)
    }
  }

  onBlur() {
    if (this.multi && this.value !== null && this.value !== undefined) {
      this.values.push(this.value)
      this.onChange(this.values)
      this.value = null;
    }
  }

  removeVal(ev, i: number) {
    this.values.splice(i, 1);
    this.onChange(this.values)
    this.onTouched();
  }

  clearValue(ev) {
    this.values = []
    this.value = null;
    this.onChange([]);
    this.onTouched();
  }
}
