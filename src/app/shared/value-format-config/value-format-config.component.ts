import {Component, forwardRef, OnInit} from '@angular/core';
import {ControlValueAccessor, NG_VALUE_ACCESSOR} from "@angular/forms";
import {ValueFormatter} from "../../interface/track-meta";
import {createValueFormatter, isCustomFormatter, isValidExpression} from "./fomatter";

@Component({
  selector: 'app-value-format-config',
  templateUrl: './value-format-config.component.html',
  styleUrls: ['./value-format-config.component.less'],
  providers: [
    {
      provide: NG_VALUE_ACCESSOR,
      useExisting: forwardRef(() => ValueFormatConfigComponent),
      multi: true
    }
  ],
})
export class ValueFormatConfigComponent implements OnInit, ControlValueAccessor {

  expression: string = '';
  unit: string = '';
  value: ValueFormatter;
  invalidExp = false;
  type: 'number' | 'rate' | 'custom' = 'number';
  preview = '';
  constructor() { }

  onChange = (value: ValueFormatter) => {}
  onTouched = () => {}

  writeValue(value: ValueFormatter): void {
    this.value = value;
    this.updateValue();
  }

  registerOnChange(fn: (value: ValueFormatter) => void): void {
    this.onChange = fn;
  }

  registerOnTouched(fn: () => void): void {
    this.onTouched = fn;
  }
  ngOnInit(): void {
  }

  updateValue() {
    if (this.value === 'number' || this.value === 'rate') {
      this.type = this.value;
      this.expression = '';
      this.unit = '';
    } else if (isCustomFormatter(this.value)) {
      this.type = 'custom'
      this.expression = this.value.expression;
      this.unit = this.value.unit;
      this.invalidExp = !isValidExpression(this.expression);
      this.preview = createValueFormatter(this.value)(10)
    } else {
      this.type = 'number'
      this.expression = '';
      this.unit = '';
    }
  }
  valueChange() {
    this.value = this.type === 'custom' ? {expression: this.expression, unit: this.unit} : this.type;
    this.onChange(this.value)
  }

  inputChange() {
    this.invalidExp = !isValidExpression(this.expression);
    this.valueChange();
    this.preview = createValueFormatter(this.value)(10)
  }


}
