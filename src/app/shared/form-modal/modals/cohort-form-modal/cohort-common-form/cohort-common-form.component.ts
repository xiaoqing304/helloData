import {Component, Input, OnInit} from '@angular/core';
import {Cohort} from "../cohort";
import {TtI18nBase} from "../../../../i18n/tt-i18n.base";
import {I18nService} from "../../../../../core/services/i18n.service";
import {FieldCategory, FilterMode, Func, TableField} from "../../../../../interface/base";
import {CommonService} from "../../../../../core/services/common.service";
import {CohortTimeType, CohortTrigger} from "../../../../../interface/cohort";
import {FormArray} from "@angular/forms";

@Component({
  selector: 'app-cohort-common-form',
  templateUrl: './cohort-common-form.component.html',
  styleUrls: ['./cohort-common-form.component.less']
})
export class CohortCommonFormComponent extends TtI18nBase implements OnInit {

  @Input() cohort: Cohort;
  CohortTimeType =  CohortTimeType
  CohortTrigger =  CohortTrigger;
  eventDim: TableField;
  FilterMode = FilterMode;
  Func = Func;
  constructor(
    protected i18nService: I18nService,
    private commonService: CommonService
  ) {
    super(i18nService)
  }

  ngOnInit(): void {
  }

  get trackFilters() {
    return this.cohort.form.get('event.trackFilters.child_filters') as FormArray;
  }
  filterFun = (v: TableField) => [FieldCategory.TrackEvent, FieldCategory.CircleEvent, FieldCategory.CombineEvent].includes(v.category_type)

  triggerChange() {
    const trigger = this.cohort.form.get('trigger').value;
    this.cohort.form.patchValue({
      condition: {
        func: Func.Count,
        dim: null,
        operator: trigger === CohortTrigger.No ? 'lteq' : 'gt',
        values: [0]
      }
    })
  }
}
