import {Component, Input, OnInit} from '@angular/core';
import {Filter, FilterMode, FilterOperator, FilterType, TableField} from "../../../interface/base";
import {FormArray, FormBuilder, FormGroup} from "@angular/forms";
import {InputBoolean} from "ng-zorro-antd";
import {TtI18nBase} from "../../i18n/tt-i18n.base";
import {TableInfo} from "../../../interface/database";
import {getFieldCategoryColor} from "../../dims-cascader/options";
import {MetaService} from "../../../core/services/meta.service";
import {CrowdService} from "../../../core/services/crowd.service";
import {CohortService} from "../../../core/services/cohort.service";
import {TTOption} from "../../tt-cascader/interface";
import {getCategoryColor} from "../../utils/color";
import {TrackServerReqService} from "../../../core/services/track-server-req.service";
import {I18nService} from "../../../core/services/i18n.service";
import {getFilterOperatorDict, getLogicalFilterOperators, isNotOperator, swapEnumKV} from "../../utils/dictionary";
import {createFilterForm, fixFilterFormGroup} from "../../utils/form";
import {DragEvent} from "../../drag/interface";

const wrapStyles = "box-sizing: content-box;padding: 4px 6px;margin: 5px 0;border: 1px dashed #ececec;background: #f9fcff;border-radius: 4px;max-height: 300px;overflow: auto;"

@Component({
  selector: 'app-filter-tag',
  templateUrl: './filter-tag.component.html',
  styleUrls: ['./filter-tag.component.less']
})
export class FilterTagComponent extends TtI18nBase implements OnInit {

  wrapStyles = wrapStyles;
  tableInfo: TableInfo;
  @Input() filterMode: FilterMode;
  @Input() filterEvents: string[];
  @Input() @InputBoolean() disableChangeFilter: boolean;
  @Input() depth: number = 0;
  @Input() maxDepth: number = Infinity;
  @Input() tableId: string | number;
  @Input() filter: Filter | FormGroup;
  @Input() @InputBoolean() disabledSwitch;
  crowds: TTOption[] =[]
  cohorts: TTOption[] = []
  filterOpNames = Object.assign(swapEnumKV(getFilterOperatorDict()), getLogicalFilterOperators())


  constructor(
    protected fb: FormBuilder,
    protected i18nService: I18nService,
    private metaService: MetaService,
    private crowdService: CrowdService,
    private cohortService: CohortService,
    private tsr: TrackServerReqService
  ) {
    super(i18nService);
  }

  ngOnInit(): void {
    this.getCrowd()
    this.getCohort()
    this.getTableInfo()
  }

  get isForm() {
    return this.filter instanceof FormGroup
  }

  getFilterValue(k: keyof Filter): any {
    if (this.isForm) {
      return (this.filter as FormGroup).get(k)?.value;
    } else {
      return this.filter?.[k];
    }
  }

  get childrenControls() {
    if (this.isForm) {
      return this.childrenFromArray.controls as FormGroup[]
    } else {
      return this.getFilterValue('child_filters') || [];
    }
  }

  get dim() {
    return this.getFilterValue('dim');
  }

  get childrenFromArray() {
    return (this.filter as FormGroup).get('child_filters') as FormArray
  }
  get parentFromArray() {
    return (this.filter as FormGroup).parent as FormArray
  }


  readonly FilterType = FilterType;

  addFilter(value: Filter) {
    const f = createFilterForm(this.fb);
    f.patchValue(value)
    this.childrenFromArray.push(f);
  }

  getLabelColor(data: TableField) {
    return getFieldCategoryColor(data?.category_type, this.tableInfo)
  }

  get operatorName() {
    const val = this.getFilterValue('operator');
    return this.filterOpNames[val] || val
  }

  isNotOperator() {
    return isNotOperator(this.getFilterValue('operator'))
  }

  getTableInfo() {
    this.metaService.getTableInfo(String(this.tsr.currentApp.factTableId)).subscribe(v => this.tableInfo = v);
  }

  get valueText() {
    const operator = this.getFilterValue('operator');
    const values = this.getFilterValue('values');
    if (['in_cohort', 'not_in_cohort'].includes(operator)) {
      return this.getValidCohortCrowdNames(values, operator, 'cohort')
    } else if (['in_crowd', 'not_in_crowd'].includes(operator)) {
      return this.getValidCohortCrowdNames(values, operator, 'crowd')
    } else {
      return values
    }
  };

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
      this.cohorts = v.map(i => ({label: i.name, value: i.id}))
    })
  }

  getValidCohortCrowdNames(values: (string | number)[], operator: FilterOperator, type: 'cohort' | 'crowd') {
    const list = type === 'cohort' ? this.cohorts : this.crowds;
    const operators = type === 'cohort' ? ['in_cohort', 'not_in_cohort'] : ['in_crowd', 'not_in_crowd'];
    if (operators.includes(operator) && list.length) {
      const dataList = values.map(i => list.find(c => c.value === i));
      return dataList.filter(i => i).map(i => i.label)
    }
  }

  get valueCategory() {
    const operator = this.getFilterValue('operator');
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

  getChangedValue() {
    const form = (this.filter as FormGroup);
    const currentValue = form.getRawValue();
    const values: Filter = {type: FilterType.Logical, operator: 'and', child_filters: [currentValue, {type: FilterType.Compare}]}
    return values;
  }

  changeSubFilter(values) {
    const form = (this.filter as FormGroup);
    fixFilterFormGroup(this.fb, form, values);
    form.patchValue(values);
  }
  removeFilterForm() {
    const parent = this.parentFromArray;
    const idx = parent.controls.indexOf(this.filter as FormGroup);
    parent.removeAt(idx);
    if (parent.controls.length === 1 && parent.parent?.parent instanceof FormArray) {
      const childValue = (parent.controls[0] as FormGroup).getRawValue();
      const grandPa = parent.parent as FormGroup;
      fixFilterFormGroup(this.fb, grandPa, childValue);
      grandPa.patchValue(childValue);
    }
  }

  allowDelete() {
    return (this.filter as FormGroup).parent instanceof FormArray
  }
  onDropHandler(ev: DragEvent<FormGroup | Filter>) {
    if (ev.data) {
      const v: Filter = ev.data instanceof FormGroup ? ev.data.getRawValue() : ev.data;
      if (this.isForm) {
        (this.filter as FormGroup).patchValue(v)
      } else {
        Object.assign(this.filter, ev.data);
      }
    }
  }
}
