import {
  Component, ElementRef,
  EventEmitter, HostBinding,
  Input,
  OnChanges,
  OnInit,
  Output,
  SimpleChanges,
  TemplateRef,
  ViewChild
} from '@angular/core';
import {FormArray, FormBuilder, FormGroup} from "@angular/forms";
import {FieldCategory, Filter, FilterType, TableField} from "../../interface/base";
import {
  CdkOverlayOrigin,
  ConnectedPosition,
  Overlay,
  OverlayConfig,
  OverlayContainer,
  OverlayRef
} from "@angular/cdk/overlay";
import {TemplatePortalDirective} from "@angular/cdk/portal";
import {Subscription} from "rxjs";
import {tap} from "rxjs/operators";
import {InputBoolean} from "ng-zorro-antd";
import {TTOption} from "../tt-cascader/interface";
import {fixField, patchFilterForm, tableFieldCompareWith} from "../utils/form";
import {TableInfo} from "../../interface/database";
import {TrackServerReqService} from "../../core/services/track-server-req.service";
import {MetaService} from "../../core/services/meta.service";
import {CommonService} from "../../core/services/common.service";
import {createOptions, getGroupType} from "../dims-cascader/options";
import {SettingsService} from "../../core/services/settings.service";
import {getCategoryColor} from "../utils/color";
import {AppOverlay} from "../../AppOverlay";
import {DeviceService} from "../../core/services/device.service";
import {getMobileColStyle} from "../utils/styleConfig";

@Component({
  selector: 'app-preview-filter-select',
  templateUrl: './preview-filter-select.component.html',
  styleUrls: ['./preview-filter-select.component.less']
})
export class PreviewFilterSelectComponent implements OnInit, OnChanges {

  private listSub: Subscription;
  private vSbs: Subscription;
  private clkBackSub: Subscription;
  private subs: Subscription[] = [];
  private _visible = false;
  value: Filter | Filter[];
  selectValues: any[] = [];
  options: TTOption[] = [];
  list: TableField[] = [];
  tableInfo: TableInfo;
  loading = false;
  overlayRef: OverlayRef;
  searchText = '';
  activeIdx = 0;
  mobileColsStyles = getMobileColStyle();
  private formCtr: FormArray | FormGroup;

  @Input() filedFilterFunc: (v: TableField) => boolean = v => [FieldCategory.TrackEvent, FieldCategory.CircleEvent].includes(v.category_type);
  @Input() overlayPositions: ConnectedPosition[];
  @Input() set filterForm(v: FormArray | FormGroup) {
    this.formCtr = v;
    if (v) this.multiple = v instanceof FormArray;
    this.value = v?.value;
    this.fixValues();
    this.listenChange(v)
  };
  @Input() @InputBoolean() allowRepeat = false;
  @Input() @InputBoolean() multiple = false;
  @Input() @InputBoolean() disabled = false;
  @Input() @InputBoolean() hideActiveStyle = false;
  @Input() @InputBoolean() disAddEmptyChildFilter = false;
  @Input() maxCount = Infinity;
  @Input() placeholder = '搜索事件或者指标名称';
  @Input() hoverExtendRef: TemplateRef<{ $implicit: TTOption }>;
  @Input() hoverExtendWrapStyles: { [k: string]: any } = {};
  @Input() matchProperties = [];
  @Input() columnStyles: { [k: string]: any }[] = [{width: '160px', height: '380px'}, {
    width: '260px',
    height: '380px',
    flex: 'auto'
  }];

  @Output() itemHoverChange = new EventEmitter<TableField | null>();
  @Output() change = new EventEmitter()


  @ViewChild('trigger') trigger: CdkOverlayOrigin;
  @ViewChild('overlayGlobalTemplate') templateGlobalPortals: TemplatePortalDirective;
  @ViewChild('searchInputRef') searchInputRef: ElementRef<HTMLInputElement>;

  @HostBinding('class.select-open') get selectOpen() {
    return this._visible
  }
  @HostBinding('class.select-close') get selectClose() {
    return !this._visible
  }
  @HostBinding('class.is-mobile') get isMobile () {
    return this.deviceService.isMobile
  }
  constructor(
    private deviceService: DeviceService,
    private overlay: AppOverlay,
    private overlayContainer: OverlayContainer,
    private fb: FormBuilder,
    private commonService: CommonService,
    private metaService: MetaService,
    private settingsService: SettingsService,
    private tsr: TrackServerReqService
  ) {
    this.subs.push(tsr.appChange.subscribe(v => this.getDataInfo()))
  }


  set visible(v) {
    this._visible = v;
    if (v) {
      this.fixValues();
      this.attachOverlay()
      setTimeout(() => !this.isMobile && this.searchInputRef.nativeElement?.focus())
    } else {
      this.detachOverlay()
    }
  }

  get visible() {
    return this._visible
  }

  get searchColStyle() {
    return this.columnStyles.reduce((prev, item) => {
      return {...prev, ...item, width: parseInt(prev.width || '0') + parseInt(item.width || '0') + 'px'};
    }, {})
  }

  get formArray() {
    return this.multiple ? this.formCtr as FormArray : null;
  }

  get formGroup() {
    return !this.multiple ? this.formCtr as FormGroup : null;
  }

  compareWith = tableFieldCompareWith;
  allowChecked = (option: TTOption) => !option.value.isGroup;


  ngOnInit(): void {
  }
  ngOnChanges(changes: SimpleChanges) {
    if (changes.hasOwnProperty('filedFilterFunc')) {
      this.createSelectOptions();
    }
  }

  ngOnDestroy() {
    this.detachOverlay();
    this.clkBackSub?.unsubscribe();
    this.vSbs?.unsubscribe();
    this.listSub?.unsubscribe();
    while (this.subs.length) {
      this.subs.pop().unsubscribe();
    }
  }

  checkedChange(ev: TTOption[] | TTOption[][]) {
    if (this.multiple) {
      const values = ev as TTOption[][];
      this.selectValues = values.map(i => i.map(ii => ii.value));
    } else {
      const values = ev as TTOption[];
      this.selectValues = values.map(i => i.value);
    }
    this.valueChange()
  }

  valueChange() {
    const values = this.getEmitValues();
    if (this.formArray) {
      this.patchArrayValue(values)
    } else if (this.formGroup) {
      this.formGroup.patchValue(values[0])
    } else {
      console.log(values);
    }
    this.change.emit(values);
  }

  patchArrayValue(values: Filter[]) {
    const oldValue = this.formArray.getRawValue();
    values.forEach(f => {
      const old = oldValue.find(o => this.compareWith(o.child_filters?.[0]?.dim, f.child_filters?.[0]?.dim));
      if (old) {
        f.child_filters = [f.child_filters[0], ...old.child_filters.slice(1)];
      }
    })
    patchFilterForm(this.fb, this.formArray, values)
    this.formArray.patchValue(values);
  }

  getEmitValues(): Filter[] {
    return this.selectValues.map(value => {
      if (Array.isArray(value)) {
        return this.wrapFilter({
          dim: value[1],
          operator: 'eq',
          type: FilterType.Predefine
        } as Filter)
      } else if (value.isGroup) {
        return null
      } else {
        return ({
          dim: value,
          operator: 'eq',
          type: FilterType.Predefine
        } as Filter)
      }
    }).filter(i => i);
  }

  wrapFilter(filter: Filter): Filter {
    const children = [filter];
    if (!this.disAddEmptyChildFilter) {
      children.push({
        type: FilterType.Logical,
        operator: "and",
        child_filters: []
      })
    }
    return {
      type: FilterType.Logical,
      operator: "and",
      child_filters: children
    };
  }


  refresh() {
    this.commonService.clearDimensionCache(this.tsr.currentApp.factTableId)
    this.getDataList().subscribe(v => {
      setTimeout(() => this.overlayRef.updatePosition(), 0);
    })
  }

  listenChange(form: FormArray | FormGroup) {
    this.vSbs?.unsubscribe();
    this.vSbs = form.valueChanges
      // .pipe(filter(_ => !this.formSelf))
      .subscribe(v => {
      this.value = v;
      this.fixValues();
    })
  }
  getDataList() {
    this.loading = true;
    return this.commonService.getDimensionCache({table_id: '' + this.tsr.currentApp.factTableId})
      .pipe(tap(v => {
        this.loading = false;
        this.list = v;
        this.fixValues();
        this.createSelectOptions();
      }, err => this.loading = false))

  }

  fixValues() {
    if (this.formArray) {
      this.value = this.formArray.getRawValue();
      this.selectValues = this.value.map(i => i.child_filters?.[0]?.dim).filter(i => i).map(i => this.createValues(i))
    } else if (this.formGroup) {
      const value = this.formGroup.getRawValue();
      this.value = value
      this.selectValues = this.createValues(value.dim)
    }
  }

  createValues(value: TableField) {
    fixField(value);
    const v = this.list.find(i => this.compareWith(i, value));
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

  createSelectOptions() {
    const list = this.list.filter(i => !i.deleted && this.filedFilterFunc(i));
    this.options = createOptions(list, this.tableInfo,
      (item: TableField) => !this.activeIdx ? true :
        (item.owner === this.tsr.ageisUserInfo?.name
          || item.owner === this.settingsService.userInfo?.username));
  }

  getDataInfo() {
    this.metaService.getTableInfo(this.tsr.currentApp.factTableId)
      .subscribe(tableInfo => {
        this.tableInfo = {...tableInfo, category_info: {...tableInfo?.category_info, '-9999': {name: '人群'}}}
      })
    this.getDataList().subscribe();
  }
  createOverlay() {
    const strategy = this.overlay.position()
      .flexibleConnectedTo(this.trigger.elementRef)
      .withPositions(this.overlayPositions || defaultPosition);
    const config = new OverlayConfig({
      positionStrategy: strategy,
      hasBackdrop: true,
      backdropClass: 'e-p-overlay'
    });
    this.overlayRef = this.overlay.create(config);
    this.clkBackSub = this.overlayRef.backdropClick().subscribe(v => {
      this.visible = false;
    });
  }

  attachOverlay() {
    if (!this.overlayRef) {
      this.createOverlay();
    }
    this.overlayRef.attach(this.templateGlobalPortals)
  }

  detachOverlay() {
    if (!this.overlayRef) {
      return;
    }
    this.overlayRef.detach()
  }
}


const defaultPosition: ConnectedPosition[] = [
  {
    originX: 'end',
    originY: 'center',
    overlayX: 'start',
    overlayY: 'center',
    panelClass: 'e-picker-center-plane'
  },
  {
    originX: 'end',
    originY: 'center',
    overlayX: 'start',
    overlayY: 'top',
    panelClass: 'e-picker-top-plane',
  },
  {
    originX: 'end',
    originY: 'center',
    overlayX: 'start',
    overlayY: 'bottom',
    panelClass: 'e-picker-bottom-plane'
  },
]
