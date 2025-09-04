import {
  ChangeDetectorRef,
  Component,
  EventEmitter,
  forwardRef,
  HostBinding,
  Input,
  OnDestroy,
  OnInit,
  Output
} from '@angular/core';
import {CommonService} from "../../core/services/common.service";
import {FormModalService} from "../form-modal/form-modal.service";
import {fixField, getNameZh, getUsage, tableFieldCompareWith} from "../utils/form";
import {TTOption} from "../tt-cascader/interface";
import {createOptions, getGroupType} from "./options";
import {getDimensionType} from "../utils/dictionary";
import {NG_VALUE_ACCESSOR} from "@angular/forms";
import {Subject, Subscription} from "rxjs";
import {distinctUntilChanged} from "rxjs/operators";
import debounce from 'lodash/debounce'
import {InputBoolean} from "ng-zorro-antd";
import {TtI18nBase} from "../i18n/tt-i18n.base";
import {I18nService} from "../../core/services/i18n.service";
import {TableField} from "../../interface/base";
import {getCategoryColor} from "../utils/color";
import {MetaService} from "../../core/services/meta.service";
import {TableInfo} from "../../interface/database";
import {DeviceService} from "../../core/services/device.service";
import {getMobileColStyle} from "../utils/styleConfig";


@Component({
  selector: 'app-dims-cascader',
  templateUrl: './dims-cascader.component.html',
  styleUrls: ['./dims-cascader.component.css'],
  providers: [
    {
      provide: NG_VALUE_ACCESSOR,
      useExisting: forwardRef(() => DimsCascaderComponent),
      multi: true
    }
  ]
})
export class DimsCascaderComponent extends TtI18nBase implements OnInit, OnDestroy {
  private fieldsProp: TableField[];
  private tableID: number | string;
  private filterFns: ((TableField) => boolean)[] = [];
  private tableChange = new Subject<{id: any, filter: any}>()
  value: TableField | TableField[];
  values = [];
  @Input() @InputBoolean() disabled: boolean = false;
  @Input() @InputBoolean() multiple: boolean = false;
  @Input() maxCount = Infinity;
  @Input() set dimsFilterFunctions(fns: ((TableField) => boolean)[]) {
    this.filterFns = fns
    this.fetchDimsList()
    this.tableChange.next({id: this.tableID, filter: fns});
  }
  @Input() placeholder: string = '请选择';
  @Input() set tableId (val) {
    this.tableID = val;
    this.getTableInfo();
    this.fetchDimsList()
    this.tableChange.next({id: val, filter: this.filterFns});
  }
  @Input() set useTableFields(v: TableField[]) {
    if (this.fieldsProp !== v) {
      this.fieldsProp = v;
      this.fetchDimsList();
    }
  } get useTableFields() {
    return this.fieldsProp;
  }
  @Input() width = '100%';
  @Input() @InputBoolean() onlyShowPoint: boolean;
  @Output() openChange = new EventEmitter<boolean>();

  tableInfo: TableInfo;
  options: TTOption[] = [];
  loading = false;
  mobileColsStyles = getMobileColStyle();
  columnStyles = [{width: '140px', minWidth: '140px', height: '300px;'}, {width: '560px', height: '300px;'}]
  dimensions = []
  subscriptions: Subscription[] = [];

  @HostBinding('class.is-mobile') get isMobile () {
    return this.deviceService.isMobile
  }
  constructor(
    private deviceService: DeviceService,
    private cdr: ChangeDetectorRef,
    private formModalService: FormModalService,
    private commonService: CommonService,
    private metaService: MetaService,
    protected i18nService: I18nService
  ) {
    super(i18nService)
  }
  onChange = (value: TableField | TableField[]) => {}
  onTouched = () => {}

  writeValue(value: TableField | TableField[]): void {
    this.value = value;
    this.fixValues();
  }

  registerOnChange(fn: (value: TableField) => void): void {
    this.onChange = fn;
  }

  registerOnTouched(fn: () => void): void {
    this.onTouched = fn;
  }

  ngOnInit() {
    this.watchCacheUpdate();
  }

  ngOnDestroy() {
    this.subscriptions.forEach(v => v.unsubscribe());
  }

  getTableInfo(id?: number) {
    this.metaService.getTableInfo(id ?? this.tableID).subscribe(v => {
      this.tableInfo = v;
      if (this.dimensions.length && !this.options.length) {
        if (this.useTableFields) {
          this.updateOption(this.useTableFields);
        } else {
          this.createOption();
        }
      }
      this.fixValues();
      this.cdr.detectChanges();
    });
  }

  watchCacheUpdate () {
    this.subscriptions.push(
      this.commonService.cacheUpdate$.subscribe(id => {
        if (!id || this.tableID == id) {
          this.fetchDimsList();
        }
      })
    )
  }


  fixValues() {
    if (this.multiple) {
      const valuesGroup = (this.value || []) as TableField[];
      this.values = valuesGroup.map(i => this.createValues(i))
    } else {
      this.values = this.createValues(this.value as TableField)
    }
  }

  createValues(value: TableField) {
    fixField(value);
    const v = this.dimensions.find(i => this.compareFn(i, value));
    if (!v) {
      return []
    }
    Object.assign(value, v);
    const group = getGroupType(value as TableField, this.tableInfo);
    return group ? [
      {
        isGroup: true,
        color: getCategoryColor(group),
        alias: group,
      },
      value
    ] : [];
  }

  filterFn(field: TableField) {
    return this.filterFns.every(fn => !fn || fn(field));
  }

  fetchDimsList = debounce(() => {
    if (this.useTableFields?.length) {
      this.updateOption(this.useTableFields);
      this.getTableInfo(this.useTableFields[0].table_id);
      return;
    }
    if (!this.tableID) return;
    this.loading = true;
    this.commonService.getDimensionCache({table_id: String(this.tableID)}).subscribe(v => {
      this.updateOption(v)
    }, error => {
      this.options = [];
      this.loading = false;
    })
  }, 100)

  updateOption(v: TableField[]) {
    this.dimensions = v;
    this.createOption();
    this.fixValues();
    this.loading = false;
    setTimeout(() => this.cdr.detectChanges());
  }

  createOption() {
    if (!this.tableInfo) {
      return;
    }
    this.options = createOptions(this.dimensions, this.tableInfo,(v) => this.filterFn(v));
  }

  valueChange() {
    if (this.multiple) {
      this.value = this.values.map(i => i[1] || []).filter(i => i)
    } else {
      this.value = this.values[1] || null;
    }
    this.onChange(this.value);
    this.onTouched()
  }

  compareFn(c1: TableField, c2: TableField): boolean {
    return tableFieldCompareWith(c1, c2)
  }

  allowCheck(option: TTOption) {
    return !option.value.isGroup;
  }

  searchFilterStr(opts: TTOption[]) {
    return opts.map(i => i.label + (i.value.description || '')).join(' ')
  }

  openChangeHandler(open) {
    this.openChange.emit(open);
  }

}
