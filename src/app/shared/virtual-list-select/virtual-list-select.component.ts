import {
  ChangeDetectionStrategy,
  ChangeDetectorRef,
  Component,
  ContentChild,
  ContentChildren,
  EventEmitter,
  forwardRef,
  Input,
  Output,
  QueryList,
  TemplateRef,
  ViewChild
} from '@angular/core';
import {Subject} from "rxjs";
import {InputBoolean, NzSelectComponent, NzSizeLDSType} from "ng-zorro-antd";
import {debounceTime, distinctUntilChanged} from "rxjs/operators";
import {VirtualOptionComponent} from "./virtual-option/virtual-option.component";
import {CdkVirtualScrollViewport} from "@angular/cdk/scrolling";
import {VirtualListSelectService} from "./virtual-list-select.service";
import {OptionsType} from "./virtual-list-select.type";
import {ControlValueAccessor, NG_VALUE_ACCESSOR} from "@angular/forms";
import {matchStringFilterSort, getNameZh} from "../utils/form";
import {isBlank} from "../utils/unit";

@Component({
  selector: 'virtual-list-select',
  templateUrl: './virtual-list-select.component.html',
  styleUrls: ['./virtual-list-select.component.css'],
  providers: [
    VirtualListSelectService,
    {
      provide: NG_VALUE_ACCESSOR,
      useExisting: forwardRef(() => VirtualListSelectComponent),
      multi: true
    }]
})
export class VirtualListSelectComponent implements ControlValueAccessor {
  private _mode: 'default' | 'multiple' | 'tags' = 'default'
  private _options: any[] = []
  onChange: (value: string | string[]) => void = () => null;
  onTouched: () => void = () => null;
  @Output() oc = new EventEmitter()
  @Output() nzOnSearch = new EventEmitter<string>();
  @Output() nzScrollToBottom = new EventEmitter<void>();
  @Output() nzOpenChange = new EventEmitter<boolean>();
  @Output() nzBlur = new EventEmitter<void>();
  @Output() nzFocus = new EventEmitter<void>();
  @ViewChild(CdkVirtualScrollViewport) cdkVSViewport: CdkVirtualScrollViewport;
  @ViewChild(NzSelectComponent) nzSelect: NzSelectComponent;
  @ContentChild(TemplateRef) optionTemplate: TemplateRef<VirtualOptionComponent>;
  @ContentChildren(VirtualOptionComponent) virtualOptions: QueryList<VirtualOptionComponent>;
  @Input() nzCustomTemplate: TemplateRef<any>;
  @Input() optionsFormatter: (OptionItem: any) => OptionsType
  @Input() filterLabelFunc: (OptionItem: any) => OptionsType
  @Input() nzSize: NzSizeLDSType = 'default'
  @Input() nzDropdownClassName: string;
  @Input() nzDropdownMatchSelectWidth = true;
  @Input() nzDropdownStyle: { [key: string]: string };
  @Input() nzNotFoundContent: string; // todo
  @Input() @InputBoolean() nzAllowClear = false;
  @Input() @InputBoolean() nzShowSearch = false;
  @Input() @InputBoolean() nzLoading = false; // todo
  @Input() @InputBoolean() nzAutoFocus = false;
  @Input() nzPlaceHolder: string;
  @Input() nzSuffixIcon: TemplateRef<void>;
  @Input() nzClearIcon: TemplateRef<void>;
  @Input() nzRemoveIcon: TemplateRef<void>;
  @Input() nzShowArrow = true;
  @Input() nzServerSearch = false;
  @Input() nzTokenSeparators: string[] = [];
  // tslint:disable-next-line:no-any
  @Input() nzMaxTagPlaceholder: TemplateRef<{ $implicit: any[] }>;
  @Input()
  set compareWith (fn) {
    this.selectService.compareWith = fn
  }
  get compareWith () {
    return this.selectService.compareWith
  }
  @Input()
  set nzMaxMultipleCount (val) {
    this.clearOverValue(val)
    this.selectService.nzMaxTagCount = val
  }
  get nzMaxMultipleCount () {
    return this.selectService.nzMaxTagCount
  }
  @Input()
  set nzMaxTagCount (val) {
    this.clearOverValue(val)
    this.selectService.nzMaxTagCount = val
  }
  get nzMaxTagCount () {
    return this.selectService.nzMaxTagCount
  }
  @Input()
  set nzMode(mode) {
    this._mode = mode;
    this.selectService.setMode(mode);
  };
  get nzMode() {
    return this._mode
  }
  @Input()
  set options(val: any[]) {
    const values = val || []
    this._options = values
    this.filterOption = values
    this.measureRenderedContentWidth()
    if (this.searchWords) this.filterSub.next(this.searchWords);
    if (!isBlank(this.value)) this.setValues(this.value) // option在value后被赋值时
  }
  get options(): any[] {
    return this._options
  }
  @Input()
  set nzOpen(value: boolean) {
    this.open = value;
  }
  @Input() nzDisabled = false

  get dropClass () {
    return this.hideInputTip ? 'hide-input-tip' : 'virtual-drop'
  }

  value: any | any[];
  filterOption: any[];
  filterSub = new Subject()
  open = false
  viewHeight: string | number = 0;
  contentMinWidth: string | number = 0;
  selectedList = []
  hideInputTip = false
  searchWords: string;

  constructor(
    private selectService: VirtualListSelectService,
    private cdr: ChangeDetectorRef,
  ) {
  }

  writeValue(value: any[]): void {
    // 上层form赋值
    this.value = value || [];
    this.setValues(value)
  }

  registerOnChange(fn: (value: string | string[]) => void): void {
    this.onChange = fn;
  }

  registerOnTouched(fn: () => void): void {
    this.onTouched = fn;
  }

  setDisabledState(isDisabled: boolean): void {
    this.nzDisabled = isDisabled;
  }


  ngOnInit(): void {
    this.selectService.valueChange$.subscribe((value) => {
      // 点击VirtualOptions的选择取消
      this.value = value
      this.onChange(value)
      this.selectedList = this.getSelectedList()
      if (value && (this.nzMode === 'default' || this.nzMaxTagCount === value.length)) {
        this.open = false
      }
    })
  }

  ngAfterViewInit(): void {
  }

  ngAfterContentInit(): void {
    this.filterOnInput()
  }

  ngOnDestroy(): void {
    this.filterSub.complete()
  }

  modalChange(value): void {
    // 输入框内删除、tags模式添加新元素时触发
    if (this.nzMode === 'tags' && this.nzTokenSeparators && this.nzTokenSeparators.length) {
      let last = value.pop();
      if (last) {
        last = [last];
        this.nzTokenSeparators.forEach(s => {
          last = last.reduce((pre, str) => [...pre, ...str.split(s)], [])
        })
        value = value.concat(last).filter(i => !!i)
      }
    }
    if (value && this.nzMaxTagCount && ['tags', 'multiple'].includes(this.nzMode)) {
      value = value.slice(0, this.nzMaxTagCount)
    }
    this.value = value
    this.setValues(value)
    this.onChange(value)
    this.onTouched();
  }

  getLabel(value): string {
    return this.selectService.getLabel(value)
  }

  openChange(isOpen) {
    console.log(isOpen)
    if (isOpen) {
      this.measureRenderedContentSize()
      setTimeout(() => {
        this.cdkVSViewport?.checkViewportSize()
      })
    }
    this.open = isOpen
    this.oc.emit(isOpen);
  }

  setValues(values) {
    let valuesData, typedOptions = this.optionsFormatter ? this.options.map(i => this.optionsFormatter(i)) : this.options;
    if (values) {
      this.selectService.checkOptionType(typedOptions[0])
      switch (this.nzMode) {
        case 'default':
          valuesData = typedOptions.find(item => this.compareWith(values, item.nzValue))
          if (valuesData) this.value = valuesData.nzValue
          break;
        case "multiple":
          valuesData = typedOptions.filter(item => !!values.find(i => this.compareWith(i, item.nzValue)))
          if (valuesData.length) this.value = valuesData.map(i => i.nzValue)
          break;
        case "tags":
          valuesData = values.map(val => {
            const data = typedOptions.find(i => this.compareWith(i.nzValue, val))
            return data ? data : {nzValue: val, nzLabel: val}
          });
          this.value = valuesData.map(i => i.nzValue)
          break;
      }
    }
    this.selectService.setValues(valuesData)
    this.selectedList = this.getSelectedList()
  }

  onSearch (ev) {
    this.searchWords = ev
    this.nzOnSearch.emit(ev)
    if (!this.nzServerSearch) this.filterSub.next(ev)
  }
  onBlur (ev) {
    this.nzBlur.emit(ev)
  }
  onFocus (ev) {
    this.nzFocus.emit(ev)
  }
  onScroll (ev) {
    if (ev === this.options.length - 1) {
      this.nzScrollToBottom.emit()
    }
  }
  filterOnInput () {
    this.filterSub.pipe(
      debounceTime(300),
    ).subscribe(val => {
      val = String(val).trim()
      const filterFunc = this.filterLabelFunc || this.optionsFormatter
      if (this.options[0]) this.selectService.checkOptionType(
        this.optionsFormatter ? this.optionsFormatter(this.options[0]) :  this.options[0]
      )
      if (!val) {
        this.filterOption = this.options.filter(i => !i.deleted)
      } else {
        if (this.nzMode === 'tags') {
          this.filterOption = this.sortFilter(val, filterFunc).filter(i => !i.deleted);
          this.hideInputTip = !!this.filterOption.find(item =>     // 选项相同时隐藏输入提示
            String((this.optionsFormatter ? this.optionsFormatter(item).nzLabel : item.nzLabel) || '') === val)
        } else {
          this.filterOption = this.sortFilter(val, filterFunc).filter(i => !i.deleted);
        }
      }
      this.cdr.detectChanges()
      this.measureRenderedContentSize()
      this.measureRenderedContentWidth()
    })
  }

  sortFilter (val, filterFunc) {
    return matchStringFilterSort(
      this.options,
      val,
      (item) =>
        String((filterFunc ? filterFunc(item).nzLabel : item.nzLabel) || '')
    )
  }

  getSelectedList(): OptionsType[] {
    if (!this.value) return [];
    if (this.nzMode === 'default') {
      return [{
        nzValue: this.value,
        nzLabel: this.getLabel(this.value)
      }]
    } else {
      return this.value.map(val => ({nzValue: val, nzLabel: this.getLabel(val)}))
    }
  }

  measureRenderedContentSize () {
    setTimeout(() => {
      if (!this.cdkVSViewport) return
      const contentSize = this.cdkVSViewport.measureRenderedContentSize()
      this.viewHeight = contentSize || 0
      this.cdr.detectChanges()
      this.cdkVSViewport.scrollToIndex(0)
      this.nzSelect.updateCdkConnectedOverlayPositions()
    })
  }
  measureRenderedContentWidth () {
    if (this.nzDropdownMatchSelectWidth) return
    let typedOptions = this.filterLabelFunc ? this.filterOption.map(i => this.filterLabelFunc(i)) : this.filterOption;
    this.contentMinWidth = Math.max.apply(null, typedOptions.map(i => {
      const labelLength = i.nzLabel ? i.nzLabel.length : 0
      const descLength = i.nzValue && i.nzValue.description ? getNameZh(i.nzValue.description).length * 2 : 0
      return labelLength + descLength
    }).slice(0, 10000).concat(0)) * 8 + 80
    this.viewHeight = typedOptions.length > 10 ? 300 : typedOptions.length * 32
  }

  clearOverValue (count) {
    if (this.value && this.value.length > count) {
      const values = this.value.slice(0, count)
      this.value = values
      this.setValues(values)
      this.onChange(values)
      this.onTouched();
    }
  }
}
