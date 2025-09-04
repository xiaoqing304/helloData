import {Component, Input, OnDestroy, OnInit} from '@angular/core';
import {FormBuilder, FormControl, FormGroup, Validators} from "@angular/forms";
import {CommonService} from "../../../../core/services/common.service";
import {createFilterForm, tableFieldCompareWith, validateForm} from "../../../utils/form";
import {TtI18nBase} from "../../../i18n/tt-i18n.base";
import {I18nService} from "../../../../core/services/i18n.service";
import {Func, TableField} from "../../../../interface/base";
import {Cohort} from "./cohort";
import {CohortService} from "../../../../core/services/cohort.service";
import {mergeMap, skipWhile, tap} from "rxjs/operators";
import {of, throwError} from "rxjs";
import {CohortParam} from "../../../../interface/cohort";

@Component({
  selector: 'app-cohort-form-modal',
  templateUrl: './cohort-form-modal.component.html',
  styleUrls: ['./cohort-form-modal.component.less']
})
export class CohortFormModalComponent extends TtI18nBase implements OnInit, OnDestroy {

  @Input() isCopy: boolean;
  @Input() id: number;
  cohort: Cohort;
  Func = Func;
  loading = false;
  dataset$ = this.commonService.getDatasetCache();
  actorFilters = [(field: TableField) => field.actor_key]

  constructor(
    private commonService: CommonService,
    private cohortService: CohortService,
    private fb: FormBuilder,
    protected i18nService: I18nService
  ) {
    super(i18nService)
  }

  ngOnInit(): void {
    this.initCohort()
  }

  ngOnDestroy() {
    this.cohort?.destroy();
  }

  initCohort() {
    this.cohort = new Cohort(this.fb, this.commonService, false, this.cohortService)
    if (this.id) {
      if (!this.isCopy) {
        this.cohort.form.get('name').disable()
        this.cohort.form.get('dataset').disable()
      }
      this.fetchCohort();
    }
  }

  fetchCohort() {
    this.loading = true;
    this.cohortService.getCohortDetail({cohort_id: this.id}).subscribe(v => {
      this.loading = false;
      const param = v as CohortParam;
      if (this.isCopy) {
        param.name = ''
        param.id = null;
      }
      this.cohort.setData(param);
    })
  }

  tableCompareWidth(a, b) {
    return a?.id === b?.id;
  }

  submit() {
    return validateForm(this.cohort.form)
      .pipe(mergeMap(v => v ? of(v) : throwError({valid: false})))
      .pipe(mergeMap(v => {
        const cohortParam = this.cohort.getData()
        if (this.id && !this.isCopy) {
          return this.cohortService.updateCohort(cohortParam)
        } else {
          return this.cohortService.createCohort(cohortParam)
        }
      }))
  }
}
