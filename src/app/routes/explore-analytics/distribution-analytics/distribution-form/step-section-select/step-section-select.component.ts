import {ChangeDetectionStrategy, ChangeDetectorRef, Component, forwardRef, Input, OnInit} from '@angular/core';
import {ControlValueAccessor, NG_VALUE_ACCESSOR} from "@angular/forms";
import {StepSection} from "../../../../../interface/query";
import {TTOption} from "../../../../../shared/tt-cascader/interface";
import {InputBoolean} from "ng-zorro-antd";

type Opts = number | 'custom'
type SectionVal = 'MIN' | 'MAX' | number;
@Component({
  changeDetection: ChangeDetectionStrategy.OnPush,
  selector: 'app-step-section-select',
  templateUrl: './step-section-select.component.html',
  styleUrls: ['./step-section-select.component.less'],
  providers: [
    {
      provide: NG_VALUE_ACCESSOR,
      useExisting: forwardRef(() => StepSectionSelectComponent),
      multi: true
    }
  ]
})
export class StepSectionSelectComponent implements OnInit, ControlValueAccessor {
  value: StepSection;
  selected: Opts;
  visible = false;
  @Input() @InputBoolean() disabled;
  customSection: [SectionVal, SectionVal][] = [['MIN', null],[null, 'MAX']];
  list: Opts[] = [10, 15, 25, 'custom']
  options: TTOption[] = this.list.map(item => ({label: item === 'custom' ? '自定义' : (item + '层'), value: item}))
  constructor(
    private cdr: ChangeDetectorRef
  ) { }

  onChange = (value: any) => {}
  onTouched = () => {}

  writeValue(value: StepSection): void {
    this.value = value;
    this.valueFix();
  }

  registerOnChange(fn: (value: any) => void): void {
    this.onChange = fn;
  }

  registerOnTouched(fn: () => void): void {
    this.onTouched = fn;
  }

  setDisabledState(isDisabled: boolean) {
    this.disabled = isDisabled;
    this.cdr.detectChanges();
  }

  ngOnInit(): void {
  }

  valueFix() {
    if (Array.isArray(this.value) ) {
      this.selected = 'custom';
      this.customSection = this.value
        .map((e, i, arr) => !i ? ['MIN', +e] : [+arr[i - 1], +e])
        .concat([+this.value[this.value.length - 1], 'MAX']) as [SectionVal, SectionVal][];
    } else {
      this.selected = this.value;
      this.customSection = [['MIN', null],[null, 'MAX']];
    }
    this.cdr.detectChanges();
  }

  getLabel() {
    return Array.isArray(this.value) ? '自定义' : (this.options.find(i => i.value === this.value)?.label ?? this.value);
  }

  sectionChange(value: number, level: number) {
    this.customSection[level][1] = this.customSection[level + 1][0] = value;
    this.cdr.detectChanges()
  }

  valueChange() {
    console.log(this.selected);
    if (this.selected !== 'custom') {
      this.value = this.selected;
      this.visible = false;
      this.onChange(this.selected);
      this.cdr.detectChanges();
    }
  }

  onOk() {
    if (this.customSection.every(([a, b]) => {
      a = a === 'MIN' ? -Infinity : a;
      b = b === 'MAX' ? Infinity : b;
      return b !== null && a < b
    })) {
      this.value = this.customSection.slice(0, -1).map(i => String(i[1])) as string[];
      this.selected = 'custom';
      this.visible = false;
      this.onChange(this.value);
      this.cdr.detectChanges();
    }
  }

  addSection(i: number) {
    const [a, b] = this.customSection[i];
    this.customSection.splice(i + 1, 0, [b, null])
    this.cdr.detectChanges()
  }

  removeSection(i: number) {
    this.customSection.splice(i, 1)
    this.customSection[i][0] = this.customSection[i - 1][1];
    this.cdr.detectChanges()
  }

  trackBy(i) {
    return i
  }
}
