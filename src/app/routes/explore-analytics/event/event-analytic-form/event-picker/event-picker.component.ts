import {
  Component,
  ElementRef,
  EventEmitter,
  forwardRef, HostBinding,
  Input,
  OnDestroy,
  OnInit,
  Output,
  TemplateRef,
  ViewChild
} from '@angular/core';
import {
  AbstractControl,
  ControlValueAccessor,
  FormArray,
  FormBuilder,
  FormGroup,
  NG_VALUE_ACCESSOR
} from "@angular/forms";
import {Subscription} from "rxjs";
import {Filter, FilterType, TableField} from "../../../../../interface/base";
import {InputBoolean} from "ng-zorro-antd";
import {TTOption} from "../../../../../shared/tt-cascader/interface";
import {createOptions, getGroupType} from "../../../../../shared/dims-cascader/options";
import {MetaService} from "../../../../../core/services/meta.service";
import {TrackServerReqService} from "../../../../../core/services/track-server-req.service";
import {TableInfo} from "../../../../../interface/database";
import {filter, map, mergeMap} from "rxjs/operators";
import {fixField, tableFieldCompareWith} from "../../../../../shared/utils/form";
import {EventAnalysisField, EventAnalysisFieldFunc} from "../../../../../interface/query";
import {getCategoryColor} from "../../../../../shared/utils/color";
import {SettingsService} from "../../../../../core/services/settings.service";
import {
  CdkOverlayOrigin,
  ConnectedPosition,
  Overlay,
  OverlayConfig,
  OverlayContainer,
  OverlayRef
} from "@angular/cdk/overlay";
import {TemplatePortalDirective} from "@angular/cdk/portal";
import {EventFieldsService} from "../../../event-fields.service";
import { CommonService } from 'src/app/core/services/common.service';
import {AppOverlay} from "../../../../../AppOverlay";
import {DeviceService} from "../../../../../core/services/device.service";
import {getMobileColStyle} from "../../../../../shared/utils/styleConfig";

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


@Component({
  selector: 'app-event-picker',
  templateUrl: './event-picker.component.html',
  styleUrls: ['./event-picker.component.less'],
  providers: [
    {
      provide: NG_VALUE_ACCESSOR,
      useExisting: forwardRef(() => EventPickerComponent),
      multi: true
    }
  ]
})
export class EventPickerComponent implements OnInit, OnDestroy, ControlValueAccessor {

  private _visible = false;
  options: TTOption[] = [];
  values: any[] = [];
  list: TableField[] = [];
  value: EventAnalysisField | EventAnalysisField[];
  tableInfo: TableInfo;
  searchText: string = '';
  loading = false;
  overlayRef: OverlayRef;
  activeIdx = 0;
  detailVisible = false
  detail: TTOption;
  mobileColsStyles = getMobileColStyle();
  private formSelf = false;
  private _arr: FormArray;
  private vSbs: Subscription;
  @Input() labels: string[] = [];
  @Input() events: string[] = [];
  @Input() placeholder: string = '搜索事件或者指标名称';

  @Input() set formArray(v: FormArray) {
    this._arr = v;
    this.value = v.value;
    this.fixValues();
    this.listenChange(v)
  };

  get formArray() {
    return this._arr;
  }

  private _group: FormGroup;

  @Input() set controlGroup(v: FormGroup) {
    this._group = v;
    this.value = v.value;
    this.fixValues();
    this.listenChange(v)
  };

  get controlGroup() {
    return this._group;
  }

  @Input() @InputBoolean() allowRepeat = false;
  @Input() @InputBoolean() multiple = false;
  @Input() @InputBoolean() needFilter = false;
  @Input() @InputBoolean() disabled = false;
  @Input() columnStyles: { [k: string]: any }[] = [{width: '160px', height: '380px'}, {
    width: '260px',
    height: '380px',
    flex: 'auto'
  }];
  @Input() maxCount = Infinity;
  @Input() hoverExtendRef: TemplateRef<{ $implicit: TTOption }>;
  @Input() hoverExtendWrapStyles: { [k: string]: any } = {};
  @Input() matchProperties = [];
  @Input() type: EventAnalysisField['type'] = 'event';
  @Output() itemHoverChange = new EventEmitter<TableField | null>();
  @Output() onSelect = new EventEmitter< TTOption[] | TTOption[][]>();

  private listSub: Subscription;
  private clkBackSub: Subscription;

  @HostBinding('class.is-mobile') get isMobile () {
    return this.deviceService.isMobile
  }
  @ViewChild('trigger') trigger: CdkOverlayOrigin;
  @ViewChild('overlayGlobalTemplate') templateGlobalPortals: TemplatePortalDirective;
  @ViewChild('searchInputRef') searchInputRef: ElementRef<HTMLInputElement>;
  constructor(
    private overlay: AppOverlay,
    private overlayContainer: OverlayContainer,
    private fb: FormBuilder,
    private settingsService: SettingsService,
    private metaService: MetaService,
    private trackServerReqService: TrackServerReqService,
    private eventFieldsService: EventFieldsService,
    private deviceService : DeviceService
  ) {
  }

  set visible(v) {
    this._visible = v;
    if (v) {
      this.attachOverlay()
      if (!this.isMobile) {
        setTimeout(() => this.searchInputRef.nativeElement?.focus())
      }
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

  get appId(){
    return this.trackServerReqService.currentApp.projectId
  }

  get isPath(){
    return location.href.includes('/explore-analytics/path')
  }

  ngOnInit(): void {
    this.getDataList();
  }

  // ngAfterViewInit(){
  //   const e = document.getElementById('inputRef')
  //   console.log(e);
  //   setTimeout(() => {
  //     console.log(this.inputRef);


  //   }, 300);
  // }


  ngOnDestroy() {
    this.detachOverlay();
    this.overlayRef?.dispose();
    this.clkBackSub?.unsubscribe();
    this.vSbs?.unsubscribe();
    this.listSub?.unsubscribe();
  }

  refresh() {
    this.loading = true;
    this.value = this.getEmitValues();
    setTimeout(() => {
      switch (this.type) {
        case "dimension":
          return this.eventFieldsService.updateDimensionFields(this.labels, this.events).subscribe();
        case 'crowd':
          return this.eventFieldsService.updateCrowdFieldsList().subscribe()
        case "event":
        default:
          return  this.eventFieldsService.updateEventFields(this.labels).subscribe()
      }
    }, 300)
  }

  private getDataListByType() {
    console.log('get Data List', this.type)
    switch (this.type) {
      case "dimension":
        return this.eventFieldsService.getDimensionFields();
      case 'crowd':
        return this.eventFieldsService.getCrowdList()
      case "event":
      default:
        return this.eventFieldsService.getEventFields()
    }
  }

  getDataList() {
    this.listSub?.unsubscribe();
    this.loading = true;
    this.listSub = this.getDataListByType().pipe(mergeMap(list => {
      return this.metaService.getTableInfo(this.trackServerReqService.currentApp.factTableId)
        .pipe(map(tableInfo => {
          this.tableInfo = {...tableInfo, category_info: {...tableInfo?.category_info, '-9999': {name: '人群'}}}
          return list
        }))
    })).subscribe((list: TableField[]) => {
      this.list = list.filter(i => !i.deleted);
      if (location.href.includes('/explore-analytics/path') && this.type === 'event') {
        this.list = list.filter(i => i.field_type === "predefine_filter");
      }
      this.loading = false;
      this.options = createOptions(this.list, this.tableInfo,
        (item: TableField) => !this.activeIdx ? true :
          (item.owner === this.trackServerReqService.ageisUserInfo?.name
            || item.owner === this.settingsService.userInfo?.username));
      this.fixValues();
    }, error => this.loading = false)
  }

  compareWith = tableFieldCompareWith;

  allowChecked(option: TTOption) {
    return !option.value.isGroup;
  }

  onChange = (value: EventAnalysisField | EventAnalysisField[]) => {
  }
  onTouched = () => {
  }

  writeValue(value: EventAnalysisField | EventAnalysisField[]): void {
    this.value = value;
    this.fixValues();
  }

  registerOnChange(fn: (value: EventAnalysisField | EventAnalysisField[]) => void): void {
    this.onChange = fn;
  }

  registerOnTouched(fn: () => void): void {
    this.onTouched = fn;
  }

  listenChange(form: AbstractControl) {
    this.vSbs?.unsubscribe();
    this.vSbs = form.valueChanges.pipe(filter(_ => !this.formSelf)).subscribe(v => {
      this.value = v;
      this.fixValues();
    })
  }

  tabChange() {
    this.options = createOptions(this.list, this.tableInfo,
      (item: TableField) => !this.activeIdx ? true :
        (item.owner === this.trackServerReqService.ageisUserInfo?.name
          || item.owner === this.settingsService.userInfo?.username));
    this.setOptions()
  }

  fixValues() {
    if (this.multiple) {
      const valuesGroup = (this.value as EventAnalysisField[] || []).map(i => i.field);
      this.values = valuesGroup.map(i => this.createValues(i))
    } else {
      this.values = this.createValues((this.value as EventAnalysisField)?.field)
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

  setOptions() {
    if (this.type === 'crowd' && this.values.length > 0) {
      const actorId = Array.isArray(this.values[0]) && this.values[0][1] ? this.values[0][1].actor_id : this.values[1] ? this.values[1].actor_id : null;
      this.options[0].children.map(x => {
        if ((x.value.actor_id !== actorId)) {
          x.hide = true
        }
        return x;
      })
    } else {
      if (this.options.length > 0) {
        this.options[0].children.map(x => {
          x.hide = false
          return x;
        })
      }
    }

  }


  checkedChange(ev: TTOption[] | TTOption[][]) {
    if (this.multiple) {
      const values = ev as TTOption[][];
      this.values = values.map(i => i.map(ii => ii.value));
      if (this.maxCount === 1 && this.values.length === 1) {
        this.visible = false;
      }
    } else {
      const values = ev as TTOption[];
      this.values = values.map(i => i.value);
    }
    this.setOptions()
    this.valueChange()
    this.onSelect.next(ev)
  }

  createEmitValue(field: TableField, idx?: number): EventAnalysisField {
    const defaultO: EventAnalysisField = {type: this.type, func: EventAnalysisFieldFunc.次, field: null};
    if (this.needFilter) {
      defaultO.filter = {
        type: FilterType.Logical,
        child_filters: [],
        dim: null,
        operator: "and"
      } as Filter
    }
    if (Array.isArray(this.value)) {
      const v = this.allowRepeat ? this.value[idx] : this.value.find(i => this.compareWith(i.field, field));
      const f = v || defaultO;
      return {...f, field}
    } else {
      return {...defaultO, ...this.value, field}
    }
  }

  valueChange() {
    const values = this.getEmitValues();
    this.onChange(values);
    this.onTouched();
    if (this.formArray && this.multiple) {
      this.formSelf = true;
      this.eventFieldsService.patchEventsForm(values as EventAnalysisField[], this.formArray);
      this.formSelf = false;
      this.formArray.markAsTouched({onlySelf: true})
    } else if (this.controlGroup && !this.multiple) {
      this.formSelf = true;
      this.controlGroup.patchValue(values)
      this.controlGroup.markAsTouched({onlySelf: true})
      this.formSelf = false;
    }
  }

  getEmitValues() {
    return this.multiple ?
      this.values.map(i => i[1]).flat().map((i, idx) => this.createEmitValue(i, idx))
      : (this.values?.[1] ? this.createEmitValue(this.values[1]) : null)
  }

  createOverlay() {
    const strategy = this.overlay.position()
      .flexibleConnectedTo(this.trigger.elementRef)
      .withPositions(defaultPosition);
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
    this.setOptions()
  }

  detachOverlay() {
    if (!this.overlayRef) {
      return;
    }
    this.searchText = '';
    this.overlayRef.detach()
  }
}
