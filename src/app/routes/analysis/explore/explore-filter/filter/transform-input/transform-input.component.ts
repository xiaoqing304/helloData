import {Component, ElementRef, forwardRef, OnInit, ViewChild} from '@angular/core';
import {ControlValueAccessor, NG_VALUE_ACCESSOR} from "@angular/forms";

@Component({
  selector: 'app-transform-input',
  templateUrl: './transform-input.component.html',
  styleUrls: ['./transform-input.component.less'],
  providers: [
    {
      provide: NG_VALUE_ACCESSOR,
      useExisting: forwardRef(() => TransformInputComponent),
      multi: true
    }
  ]
})
export class TransformInputComponent implements OnInit, ControlValueAccessor {

  value = '';
  isEdit = true;
  transformTime: any;

  @ViewChild('input', {static: false}) inputRef: ElementRef
  constructor() { }
  onChange = (value: string) => {}
  onTouched = () => {}

  writeValue(value: string): void {
    this.value = value;
    this.transform();
  }

  registerOnChange(fn: (value: string) => void): void {
    this.onChange = fn;
  }

  registerOnTouched(fn: () => void): void {
    this.onTouched = fn;
  }
  ngOnInit(): void {
  }

  onInput() {
    this.onChange(this.value);
    this.onTouched();
  }

  onBlur() {
    this.onChange(this.value);
    this.onTouched();
    this.transform();
  }

  transform() {
    if (!this.value) return
    clearTimeout(this.transformTime);
    this.transformTime = setTimeout(() => {
      this.isEdit = false;
    }, 1000);
  }

  onFocus() {
    clearTimeout(this.transformTime);
  }

  onClick() {
    this.isEdit = true;
    setTimeout(() => {
      this.inputRef.nativeElement.focus();
    })
  }
}
