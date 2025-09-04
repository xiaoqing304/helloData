import {AfterViewInit, ChangeDetectorRef, Component, Input, NgZone, OnDestroy, OnInit} from '@angular/core';
import {FormBuilder, FormControl, FormGroup} from "@angular/forms";
import {CommonService} from "../../core/services/common.service";
import {BehaviorSubject, forkJoin, Subscription} from "rxjs";
import {debounceTime, distinctUntilChanged, map, mergeMap, skipWhile, tap} from "rxjs/operators";
import {
  getDimensionType,
  getFieldTypeOperatorDict,
  getFilterOperatorDict,
  getOperatorTipMessage,
  isNotOperator,
  isOnlyOneValueOperator,
  onlyOneValueOperators
} from "../utils/dictionary";
import {isBlank, isNumberType} from "../utils/unit";
import {tableFieldCompareWith} from "../utils/form";
import {InputBoolean} from "@delon/util";
import {getFieldCategoryColor} from "../dims-cascader/options";
import {TtI18nBase} from "../i18n/tt-i18n.base";
import {I18nService} from "../../core/services/i18n.service";
import {CrowdService} from "../../core/services/crowd.service";
import {FieldCategory, Filter, FilterMode, TableField} from "../../interface/base";
import {getCategoryColor} from "../utils/color";
import {DragEvent} from "../drag/interface";
import {TableInfo} from "../../interface/database";
import {MetaService} from "../../core/services/meta.service";
import {CohortService} from "../../core/services/cohort.service";
import {SettingsService} from "../../core/services/settings.service";
import {CrowdTableInfo} from "../../interface/crowd";
import {TTOption} from "../tt-cascader/interface";

const allowFieldsType = ['original_column', 'lookup_column','derived_column'];
@Component({
  selector: 'transform-filter-select',
  templateUrl: './transform-filter-select.component.html',
  styleUrls: ['./transform-filter-select.component.less']
})
export class TransformFilterSelectComponent extends TtI18nBase implements OnInit, OnDestroy, AfterViewInit {
  tableInfo: TableInfo;
  private _tableId: string
  private factTable: string
  private _actorKey: any;
  private prevOperator;
  private actorVal: string
  private _mode: FilterMode = FilterMode.Default
  private extendDimension: TableField[];
  @Input() filterEvents: string[];
  @Input() set showText(v: boolean) {
    if (typeof v === 'boolean' && this.canSelect !== v) {
      this.canSelect = v;
    }
  }
  @Input() set extendDimKeys (keys: string[]) {
    if (keys && keys.length) {
      // @ts-ignore
      this.extendDimension = keys.map(k => ({id: k, alias: k, data_type: 'string', type: k, values_type: "column_name"}))
      this.dimension.push(...this.extendDimension);
      this.filteredDimension.push(...this.extendDimension);
    }
  };
  @Input() @InputBoolean() needTransform: boolean = false;
  @Input() dimsFetchConfig: { main_columns_only?: string, columns_only?: string };
  @Input() anyEvent: boolean = false
  @Input() filterGroup: FormGroup;
  @Input() direction: 'vertical' | 'horizontal' = 'vertical';
  @Input() set filterMode (val: FilterMode) {
    this._mode = val || FilterMode.Default
    if (this.tableId) this.notifyTableChange(this.tableId);
  };
  // @ts-ignore
  @Input() set tableId(val: string | CrowdTableInfo) {
    if (typeof val === "object") {
      if (val?.lookup_table_id !== this._tableId) {
        this._tableId = val.lookup_table_id;
        this.factTable = String(val.fact_table_id);
        this.canSelect = true;
        this.notifyTableChange(this._tableId);
      }
    } else if (val !== this._tableId) {
      this._tableId = val;
      this.factTable = val;
      this.canSelect = true;
      this.notifyTableChange(this._tableId);
    }
  }
  @Input() abExperimentId: number;
  @Input() set actorKey(val) {
    this._actorKey = val;
    switch (Object.prototype.toString.call(val)) {
      case '[object Array]':
        this.actorVal = val[0].alias;
        break;
      case '[object Object]':
        this.actorVal = val.alias;
        break;
      default:
        this.actorVal = val;
    }
  }
  get filterMode () {
    return this._mode
  }
  get actorKey() {
    return this._actorKey;
  }
  // @ts-ignore
  get tableId(): string {
    return this._tableId;
  }

  get separators (): string[] {
    if (this.filterGroup) {
      const dim = this.filterGroup.get('dim') && this.filterGroup.get('dim').value || {}
      if (dim.data_type) {
        return dim.data_type === 'string' ? [] : [',']
      } else {
        if (this.dimension && this.dimension.length) {
          const dimDetail = this.dimension.find(item => tableFieldCompareWith(item, dim)) || {}
          if (dimDetail['date_type'] === 'string') return []
        }
      }
    }
    return [',']
  }

  constructor(
    private commonService: CommonService,
    private configService: SettingsService,
    private metaService: MetaService,
    private crowdService: CrowdService,
    private cohortService: CohortService,
    private formBuild: FormBuilder,
    private _changeDetectorRef: ChangeDetectorRef,
    private ngZone: NgZone,
    protected i18nService: I18nService
  ) {
    super(i18nService)
  }
  prevVal: any
  filterOperator: TTOption[] = [];
  dimension: TableField[];
  filteredDimension: TableField[];
  fieldTypeOperatorDict = getFieldTypeOperatorDict();
  cohortsValues: any[] = [];
  tableIdEmit = new BehaviorSubject(this.tableId)
  subscriptions: Subscription[] = []
  filterFn: (field: TableField) => boolean;
  funcs = [];
  canSelect = true;
  valueSelectOpen = false;
  hideSelectTimer:any;
  hasOpen = false;
  crowds: any[] = [];
  FilterMode = FilterMode

  tipMsg (k) {
    return getOperatorTipMessage(k);
  }
  get nzMaxMultipleCount () : number {
    const operator = this.filterGroup.get('operator').value
    return isOnlyOneValueOperator(operator) ? 1 : Infinity
  }

  get valueText() {
    const operator = this.filterGroup.get('operator').value;
    const values = this.filterGroup.get('values').value;
    if (['in_cohort', 'not_in_cohort'].includes(operator)) {
      return this.getValidCohortCrowdNames(values, operator, 'cohort')
    } else if (['in_crowd', 'not_in_crowd'].includes(operator)) {
      return this.getValidCohortCrowdNames(values, operator, 'crowd')
    } else {
      return values
    }
  };

  get valueCategory() {
    const operator = this.filterGroup.get('operator').value;
    if (['in_cohort', 'not_in_cohort'].includes(operator)) {
      return '人群'
    } else if (['in_crowd', 'not_in_crowd'].includes(operator)) {
      return '画像人群'
    } else {
      return null
    }
  }

  get valueColor() {
    return getCategoryColor(this.valueCategory)
  }

  getValidCohortCrowdNames(values: (string | number)[], operator, type: 'cohort' | 'crowd') {
    const list = type === 'cohort' ? this.cohortsValues : this.crowds;
    const idKey = 'value';
    const nameKey = 'label';
    const operators = type === 'cohort' ? ['in_cohort', 'not_in_cohort'] : ['in_crowd', 'not_in_crowd'];
    if (operators.includes(operator) && list.length) {
      const dataList = values.map(i => list.find(c => c[idKey] === i));
      if (dataList.some(i => !i)) {
        setTimeout(() => {
          this.filterGroup.get('values').setValue(dataList.filter(i => i).map(i => i[idKey]))
          this.canSelect = true;
        })
      }
      return dataList.filter(i => i).map(i => i[nameKey])
    }
  }

  getCrowd() {
    this.crowdService.getCrowdListCache().subscribe((v = []) => {
      if(v) {
       this.crowds = v.map(i => ({label: i.name, value: i.id}))
      }
    })
  }

  getCohort() {
    this.cohortService.listCohorts({ fetch_all: 1 }, true).subscribe((v = []) => {
      // @ts-ignore
      this.cohortsValues = v.map(i => ({label: i.name, value: i.id}))
    })
  }

  ngOnInit() {
    this.subscriptions.push(
      this.filterGroup.valueChanges
        .pipe(
          debounceTime(300)
        )
        .subscribe(value => {
          this._changeDetectorRef.detectChanges()
        })
    )
  }

  ngAfterViewInit(): void {
    this.fetchDimension();
    this.watchDimChange();
    this.watchValueChange();
    this.watchCacheUpdate();
    this.showTexts();
  }

  ngOnDestroy(): void {
    while (this.subscriptions.length) {
      this.subscriptions.shift().unsubscribe()
    }
    this.tableIdEmit.complete()
  }

  onlyOneValue(v: string) {
    return onlyOneValueOperators.includes(v)
  }

  watchCacheUpdate () {
    this.subscriptions.push(
      this.commonService.cacheUpdate$.subscribe(id => {
        if (!id || this.tableId == id) {
          this.notifyTableChange(this.tableId)
        }
      })
    )
  }

  watchValueChange() {
    this.subscriptions.push(
      this.filterGroup.get('values').valueChanges.subscribe(v => {
        this.filterValuesChange();
      })
    )
  }

  fetchDimension() {
    const subscriber = this.tableIdEmit.pipe(
      skipWhile(i => !i),
      debounceTime(300),
      mergeMap(tableId => {
        if (!tableId) {
          throw new Error('tableId is null')
        }
        return forkJoin(
          this.metaService.getTableInfo(String(tableId)),
          this.commonService.getDimensionCache({ table_id: String(tableId), ...this.dimsFetchConfig }),
          this.commonService.getNonEmptyInfo(this.factTable)
        ).pipe(tap(([table]) => this.tableInfo = table), map(([table, val]) => val))
      }),
      map(x => {
        if (this.extendDimension && this.extendDimension) {
          x.push(...this.extendDimension)
        }
        this.cohortsValues = x.filter(i => i.field_type === 'cohort');
        return x.filter(y => !['cohort', 'composite_metric'].includes(y.field_type)) // 所有filter都不支持选择cohort、组合指标
          .map(y => ({
            ...y,
            identifier: y.id,
            type: y.field_type,
          }))
      }),
      tap(i => {
        this.getCrowd();
        this.getCohort();
      })
    ).subscribe((dimension = []) => {
      switch (this.filterMode) {
        case FilterMode.Metric: // metric中dim候选值只有 lookup_column | original_column | derived_column | metric | funnel
          this.filterFn = (item) => ['metric', 'funnel'].includes(getDimensionType(item.field_type)) ||
            allowFieldsType.includes(item.field_type);
          break;
        case FilterMode.Dashboard:
        case FilterMode.Path:
        case FilterMode.Funnel: // 只能选 "original_column", "lookup_column", "derived_column"
          this.filterFn = (item) => allowFieldsType.includes(item.field_type);
          break
        case FilterMode.Default: // explore页面filter 不能选customMetric
          this.filterFn = (item) => !['composite_metric', 'custom_metric', 'ratio_metric'].includes(item.field_type);
          break
        case FilterMode.Samples: // explore页面Samples视图 不能选measure
          this.filterFn = (item) => item.field_type !== 'time_between_steps' && !['compound', 'measure'].includes(getDimensionType(item.field_type));
          break
        case FilterMode.NotLookUp:
          this.filterFn = item => item.field_type !== 'lookup_column'
          break
        case FilterMode.Cohort:
          this.filterFn = item => item.field_type !== 'predefine_filter'
          break;
        case FilterMode.CustomFilter:
          this.filterFn = item => !['composite_metric', 'custom_metric', 'ratio_metric', 'predefine_filter'].includes(item.field_type)
          break
        case FilterMode.Retention:
          this.filterFn = item => item.category_type !== 7;
          break;
        case FilterMode.OnlyEvent:
          this.filterFn = item => [FieldCategory.CircleEvent, FieldCategory.TrackEvent].includes(item.category_type);
          break;
        case FilterMode.CombineFilter:
          this.filterFn = item => [FieldCategory.PublicColumn, FieldCategory.EventVar, FieldCategory.UserAttr].includes(item.category_type);
          break;
        case FilterMode.General:
          this.filterFn = item => [FieldCategory.PublicColumn, FieldCategory.EventVar, FieldCategory.UserAttr, FieldCategory.PredefineFilter].includes(item.category_type);
          case FilterMode.Retain:
            this.filterFn = item => [FieldCategory.PublicColumn, FieldCategory.EventVar, FieldCategory.UserAttr,FieldCategory.DerivedColumn].includes(item.category_type);
        break;
      }
      this.funcs = [this.filterFn];
      this.dimension = dimension.filter(this.filterFn);
      this.filteredDimension = this.anyEvent ? [{alias: 'AnyEvent', type: '', id: -999}, ...dimension] : dimension;
      const dimValue = this.filterGroup.get('dim').value
      if (dimValue) {
        this.changeOptions(dimValue)
      }
      this._changeDetectorRef.detectChanges()
    });
    this.subscriptions.push(subscriber)
  }

  dimOpenChange(open) {
    this.hasOpen = open;
    if (open) {
      this.prevVal = this.filterGroup.get('dim').value;
      console.log(this.funcs);
      this.filterNonEmptyDims();
    } else {
      setTimeout(() => {
        this.clearValues(this.filterGroup.get('dim').value || {});
        this.showTexts();
      })
    }
  }

  filterNonEmptyDims() {
    let quickEventKeys = [];
    const eventKey = this.commonService.noEmptyEventColumnName[this.factTable] || 'quick_event_id';
    if (this.filterEvents?.length) {
      quickEventKeys = this.filterEvents;
    } else if (this.filterMode === FilterMode.Cohort) {
      quickEventKeys = this.filterGroup.parent?.parent?.parent?.get('event.eventId')?.value || [];
    } else {
      let filters = this.filterGroup.parent?.value;
      if (Array.isArray(filters)) {
        quickEventKeys = filters.filter(i => i.dim && i.dim.alias === eventKey && ['in', 'eq'].includes(i.operator))
          .reduce((p,item) => Array.from(new Set([...p, ...(item.values || [])])), []);
      }
    }
    if (quickEventKeys.length && this.commonService.noEmptyColumnMap[this.factTable]) {
      const keys = Array.from(new Set(quickEventKeys.flatMap(k => this.commonService.noEmptyColumnMap[this.factTable][k] || [])));
      if (keys.length) {
        this.funcs = [this.funcs[0], (item: TableField) => item.field_type !== 'original_column' || keys.includes(item.alias) || keys.includes(item.source_name)];
        return;
      }
    }
    if (this.funcs.length > 1) {
      this.funcs = [this.funcs[0]];
    }
  }

  notifyTableChange(tableId) {
    this.tableIdEmit.next(tableId);
  }

  watchDimChange() {
    // dim值修改后清空后俩项选中值
    let time
    this.subscriptions.push(
      this.filterGroup.get('dim').valueChanges.pipe(
        tap(v => this.showTexts()),
        distinctUntilChanged((a, b) => tableFieldCompareWith(a, b)),
      ).subscribe((val) => {
        if (val) {
          if (val.identifier && val.type && !val.id && !val.field_type) {
            val.id = val.identifier;
            val.field_type = val.type;
          }
          this.changeOptions(val)
          if (val.type === 'predefine_filter') {
            this.filterGroup.patchValue({type: 'predefine'})
          } else {
            this.filterGroup.patchValue({type: 'compare'})
          }
        } else {
          this.canSelect = true;
        }
      })
    );
  }

  operatorOpenChange(open) {
    this.hasOpen = open;
    if (open) {
      this.prevOperator = this.filterGroup.get('operator').value
    } else {
      this.resetValues();
    }
  }

  resetValues() {
    const operator = this.filterGroup.get('operator').value;
    const values = this.filterGroup.get('values').value;
    if (
      operator.includes('cohort') !== this.prevOperator.includes('cohort') ||
      operator.includes('crowd') !== this.prevOperator.includes('crowd')
    ) {
      // 不是两次都包含 cohort 或者 crowd 时，清除值；
      this.filterGroup.get('values').reset()
    } else if (isOnlyOneValueOperator(operator) && values?.length > 1) {
      this.filterGroup.get('values').setValue(values.slice(0, 1))
    }
  }

  clearValues (val) {
    if (this.compareWith(this.prevVal, val)) {
      return ;
    }
    this.prevVal = val;
    const operator = this.filterGroup.get('operator') as FormControl;
    const values = this.filterGroup.get('values') as FormControl;
    if (operator.value || values.value) {
      operator.reset();
      values.reset();
    }
    this.filterGroup.get('operator').setValue(this.filterOperator?.[0]?.value)
  }

  changeOptions (val) {
    if (val && isBlank(this.dimension) && this.tableId) {
      this.tableIdEmit.next(this.tableId)
    }
    this.filterOperator = this.getFilterOperator(val).map(i => ({value: i.name, label: i.alias}))
  }

  getFilterOperator(dim) {
    if (isBlank(dim) || isBlank(this.filteredDimension)) {
      return [];
    }
    /** 拿到的dim没有data_type信息，需要从dimension集合里面查找 */
    dim = this.filteredDimension.find(v => tableFieldCompareWith(v, dim));
    if (!dim) return []
    const dataType = dim.data_type ? dim.data_type : 'int';
    if (dim.actor_key && this.filterMode !== FilterMode.Cohort) {
      return [
        ...this.fieldTypeOperatorDict[dataType],
        { alias: 'in crowd', name: getFilterOperatorDict()['in crowd'] },
        { alias: 'not in crowd', name: getFilterOperatorDict()['not in crowd'] }
      ];
    } else {
      return this.fieldTypeOperatorDict[dataType] || [];
    }
  }

  getDimensionType(x) {
    return getDimensionType(x.field_type);
  }

  isNumberType (field: TableField) {
    return field && (isNumberType(field.data_type) || this.isMetric(field))
  }

  isMetric (field: TableField) {
    return field && getDimensionType(field.field_type) === 'metric'
  }


  compareWith (a, b) {
    return tableFieldCompareWith(a, b);
  }

  valuesOpenChange(v) {
    this.hasOpen = v;
    this.valueSelectOpen = v;
    if (!this.valueSelectOpen) {
      this.showTexts();
    }
  }

  filterValuesChange() {
    if (!this.valueSelectOpen && this.canSelect) {
      this.showTexts();
    }
  }

  showSelects(ev) {
    this.canSelect = true;
  }
  showTexts() {
    if (!this.needTransform || !this.canSelect) return;
    clearTimeout(this.hideSelectTimer);
    this.hideSelectTimer = setTimeout(() => {
      const filterValue = this.filterGroup.getRawValue();
      if (!this.hasOpen &&
        (filterValue.dim?.field_type === 'predefine_filter' ||
          filterValue.dim && filterValue.operator && filterValue.values?.length && this.filterGroup.valid)) {
        this.canSelect = false
      }
    }, 500)
  }
  getLabelColor(data: TableField) {
    return getFieldCategoryColor(data?.category_type, this.tableInfo)
  }

  getOperatorName(val: string) {
    return this.filterOperator?.find(i => i.value === val)?.label;
  }

  isNotOperator() {
    return isNotOperator(this.filterGroup.get('operator')?.value)
  }

  onDropHandler(ev: DragEvent<FormGroup | Filter>) {
    if (ev.data) {
      this.ngZone.run(() => {
        this.filterGroup.patchValue(ev.data instanceof FormGroup ? ev.data.getRawValue() : ev.data);
        this.showTexts();
      })
    }
  }
}
