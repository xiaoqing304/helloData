import {AbstractControl, FormArray, FormBuilder, FormGroup} from "@angular/forms";
import {Cohort} from "../../cohort-form-modal/cohort";
import {TableField} from "../../../../../interface/base";
import {CommonService} from "../../../../../core/services/common.service";
import {createFilterForm} from "../../../../utils/form";
import {CohortParam, CohortTimeType} from "../../../../../interface/cohort";
import {CrowdTableInfo} from "../../../../../interface/crowd";


export type CrowdFilterType = 'behavior' | 'property';

const defaultActorDim = {
  alias: "actor_user_id",
  identifier: 5175,
  type: "original_column",
}
let id = 0
export class CrowdFilter {
  id = id++;
  form: FormGroup;
  cohorts: Cohort[] = [];
  children: CrowdFilter[] = [];
  parent: CrowdFilter;
  fields: TableField[] = [];
  actor: TableField = defaultActorDim;

  constructor(
    private parentForm: FormGroup | FormArray,
    private commonService: CommonService,
    private fb: FormBuilder,
    public isRoot: boolean = true
  ) {
    this.initForm();
    this.updateFields();
  }

  // @ts-ignore
  get filterArray() {
    return this.form.get('filters') as FormArray;
  }

  get crowdTableInfo(): CrowdTableInfo {
    if (this.parent) {
      return this.parent.crowdTableInfo
    } else {
      return this.parentForm.get('crowdTableInfo')?.value;
    }
  }
  updateFields() {
    if (!this.crowdTableInfo?.fact_table_id) return;
    this.commonService.getDimensionCache({table_id: '' + this.crowdTableInfo.fact_table_id}).subscribe(v => {
      this.fields = v;
      this.actor = v.find(i => i.actor_key) || defaultActorDim;
    })
    this.children.forEach(i => i.updateFields());
  }

  private initForm() {
    this.form = this.fb.group({
      type: ['logical'],
      operator: ['and'],
      filters: this.fb.array([]),
    })
    if (this.parentForm instanceof FormArray) {
      this.parentForm.push(this.form)
    } else {
      this.parentForm.setControl('conditions', this.form)
    }
  }

  addFilter(type: CrowdFilterType, filterData?: any, cohortData?: any, notChangeDirty?: boolean): FormGroup | CrowdFilter {
    if (this.isRoot) {
      const newInstance = new CrowdFilter(this.form.get('filters') as FormArray, this.commonService, this.fb, false);
      this.children.push(newInstance);
      newInstance.parent = this;
      this.updateFields();
      newInstance.addFilter(type, filterData, cohortData);
      return newInstance;
    }
    const item = this.fb.group({
      type: [type],
      filter: createFilterForm(this.fb),
      filterTimeType: [CohortTimeType.Current],
      cohort: null
    })
    if (type === 'behavior') {
      this.createCohort(item, cohortData)
    }
    if (filterData) {
      setTimeout(() => {
        item.patchValue({filter: filterData})
      })
    }
    this.insertItem(item, type);
    if (!notChangeDirty) {
      this.filterArray.markAsUntouched()
      this.filterArray.markAsDirty()
    }
    return item;
  }

  private createCohort(item: FormGroup, cohortData?: any) {
    const cohort = new Cohort(this.fb, this.commonService, true);
    cohort.form.patchValue({
      dataset: {
        id: this.crowdTableInfo.fact_table_id
      }
    })
    if (cohortData) {
      cohort.setData(cohortData as CohortParam);
    }
    this.cohorts.push(cohort);
    item.setControl('cohort', cohort.form);
    item.patchValue({
      filter: {
        dim: this.actor,
        type: 'compare',
        operator: 'in_cohort',
        values: [cohort.id]
      },
      cohort: {
        actor: this.actor
      }
    });
  }

  private insertItem(item: FormGroup, type: CrowdFilterType) {
    let typeIndex = 0;
    for (let i = this.filterArray.controls.length - 1; i >= 0; i--) {
      if (this.filterArray.controls[i].get('type').value === type) {
        typeIndex = i + 1;
        break;
      }
    }
    if (typeIndex > 0 || type === 'property') {
      this.filterArray.insert(typeIndex, item);
    } else {
      this.filterArray.push(item);
    }
  }

  deleteFilter(i: number, notDelParentWhenEmpty?: boolean, notChangeDirty?: boolean) {
    const filter = this.filterArray.at(i);
    if (this.isRoot) {
      const idx = this.children.findIndex(i => i.form === filter);
      this.children[idx]?.destroy();
      this.children.splice(idx, 1);
    } else {
      if (filter.get('type').value === 'behavior') {
        const cohortForm = filter.get('cohort')
        const cohortIdx = this.cohorts.findIndex(i => i.form === cohortForm);
        if (cohortIdx >=0 ) {
          this.cohorts[cohortIdx].destroy();
          this.cohorts.splice(cohortIdx, 1)
        }
      }
    }
    this.filterArray.removeAt(i);
    if (!notChangeDirty) {
      this.filterArray.markAsUntouched()
      this.filterArray.markAsDirty()
    }
    if (!notDelParentWhenEmpty && !this.filterArray.length && this.parent) {
      const idx = this.parent.filterArray.controls.findIndex(i => i === this.form)
      this.parent.deleteFilter(idx);
    }
  }

  setData(conditions, cohorts) {
    this.clearFilter();
    const {type, operator, child_filters} = conditions;
    this.form.patchValue({type, operator});
    child_filters.forEach(filter => {
      if (this.isRoot && filter.type === 'logical') {
        const child = this.addFilter(filter.operator === 'in_cohort' ? 'behavior' : 'property') as CrowdFilter;
        child.setData(filter, cohorts);
      } else if (filter.type === 'compare') {
        const cohortData = filter.operator === 'in_cohort' && cohorts.find(i => i.id === filter.values?.[0]);
        this.addFilter(filter.operator === 'in_cohort' ? 'behavior' : 'property', filter, cohortData, true)
      } else {
        // 数据非两层结构时 todo
      }
    })
    this.form.markAsUntouched();
    this.form.markAsPristine();
  }

  getData() {
    const filterData = this.form.getRawValue();
    if (this.isRoot) {
      const childrenData = this.children.map(i => i.getData());
      return {
        conditions: {
          type: filterData.type,
          operator: filterData.operator,
          child_filters: childrenData.map(i => i.conditions)
        },
        cohorts: childrenData.flatMap(i => i.cohorts)
      }
    } else {
      return {
        conditions: {
          type: filterData.type,
          operator: filterData.operator,
          child_filters: filterData.filters.map(i => i.filter)
        },
        cohorts: this.cohorts.map(i => i.getData())
      }
    }
  }

  clearFilter(notChangeDirty?: boolean) {
    if (this.isRoot) {
      while (this.children.length) {
        this.children.shift().destroy();
      }
    }
    while (this.filterArray.length) {
      this.deleteFilter(0, true, notChangeDirty)
    }
  }

  getCohort(filter: AbstractControl) {
    if(filter.get('type').value !== 'behavior') {
      return
    }
    const cohortForm = filter.get('cohort');
    return this.cohorts.find(i => i.form === cohortForm);
  }

  destroy() {
    this.clearFilter();
  }

  isGroupInstance(filter: AbstractControl) {
    return this.children.some(i => i.form === filter);
  }

  getInstance(filter: AbstractControl) {
    return this.children.find(i => i.form === filter)
  }

}
