import {
  ChangeDetectionStrategy,
  ChangeDetectorRef,
  Component,
  EventEmitter, forwardRef,
  Input,
  OnInit,
  Output,
  TemplateRef
} from '@angular/core';
import {TTOption} from "../tt-cascader/interface";
import {NG_VALUE_ACCESSOR} from "@angular/forms";
import {InputBoolean} from "ng-zorro-antd";

@Component({
  changeDetection: ChangeDetectionStrategy.OnPush,
  selector: 'tt-single-select',
  templateUrl: './tt-single-select.component.html',
  styleUrls: ['./tt-single-select.component.css'],
  providers: [
    {
      provide: NG_VALUE_ACCESSOR,
      useExisting: forwardRef(() => TtSingleSelectComponent),
      multi: true
    }
  ]
})
export class TtSingleSelectComponent implements OnInit {

  values = []
  @Input() value: any;
  @Input() @InputBoolean() disabledClear: boolean;
  @Input() options: TTOption[] = [];
  @Input() placeholder: string = '请选择';
  @Input() optionTemplate: TemplateRef<any>;
  @Input() contentTemplate:  TemplateRef<any>;
  @Input() width: string = '100%';
  @Input() compareWith = (a: any, b: any) => a === b;
  @Input() columnStyles: {[k: string]: any};
  @Input() searchFilterStr = (data: TTOption) => data?.label;
  @Input() matchProperties: string[];

  @Output() openChange = new EventEmitter();
  constructor(
    private cdr: ChangeDetectorRef
  ) { }

  searchFilterFn = (data: TTOption[]): string => {
    return this.searchFilterStr(data[0])
  }

  onChange = (value: any) => {}
  onTouched = () => {}

  writeValue(value: any): void {
    this.value = value;
    this.values = value ? [value] : [];
    this.cdr.detectChanges();
  }

  registerOnChange(fn: (value: any) => void): void {
    this.onChange = fn;
  }

  registerOnTouched(fn: () => void): void {
    this.onTouched = fn;
  }

  ngOnInit(): void {
  }

  valueChange () {
    this.value = this.values?.[0] || null;
    this.onChange(this.value)
    this.onTouched();
  }
}
