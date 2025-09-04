import {
  ChangeDetectionStrategy,
  ChangeDetectorRef,
  Component, ElementRef,
  forwardRef,
  Input,
  OnChanges,
  OnInit,
  SimpleChanges
} from '@angular/core';
import {InputBoolean} from "ng-zorro-antd";
import {MetaService} from "../../../../../core/services/meta.service";
import {ControlValueAccessor, NG_VALUE_ACCESSOR} from "@angular/forms";

@Component({
  changeDetection: ChangeDetectionStrategy.OnPush,
  selector: 'app-column-select',
  templateUrl: './column-select.component.html',
  styleUrls: ['./column-select.component.less'],
  providers: [
    {
      provide: NG_VALUE_ACCESSOR,
      useExisting: forwardRef(() => ColumnSelectComponent),
      multi: true
    }
  ]
})
export class ColumnSelectComponent implements OnInit, OnChanges, ControlValueAccessor {

  value: string | string[];
  options: { label: string, value: string }[] = [];
  @Input() @InputBoolean() isMulti: boolean;
  @Input() @InputBoolean() disabled: boolean;
  @Input() tableName: string;

  constructor(
    public el: ElementRef,
    private metaService: MetaService,
    private changeDetectorRef: ChangeDetectorRef
  ) {
  }

  onChange(v: string | string[]) {
  }

  onTouched() {
  }

  writeValue(obj: any) {
    this.value = obj;
  }

  registerOnChange(fn: (v: string | string[]) => void) {
    this.onChange = fn;
  }

  registerOnTouched(fn: any) {
    this.onTouched = fn;
  }

  setDisabledState(isDisabled: boolean) {
    this.disabled = isDisabled;
    this.changeDetectorRef.detectChanges();
  }

  ngOnInit(): void {
  }

  ngOnChanges(changes: SimpleChanges) {
    if (changes.hasOwnProperty('isMulti')) {
      if (changes.isMulti.currentValue && !Array.isArray(this.value)) {
        this.value = this.value ? [this.value] : [];
      } else if (!changes.isMulti.currentValue && Array.isArray(this.value)) {
        this.value = this.value[0];
      }
    }
    if (changes.hasOwnProperty('tableName')) {
      if (changes.tableName.previousValue) {
        this.value = this.isMulti ? [] : null;
      }
      this.fetchColumns();
    }
  }

  fetchColumns() {
    this.metaService.getTableColumns(this.tableName).subscribe(v => {
      this.options = v.map(i => ({label: i, value: i}));
      this.changeDetectorRef.detectChanges();
    })
  }

  selectChange() {
    console.log('select Change', this.value);
    this.onChange(this.value);
  }
}
