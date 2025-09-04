import {Component, Input, OnDestroy, OnInit} from '@angular/core';
import {TtI18nBase} from "../../../../i18n/tt-i18n.base";
import {I18nService} from "../../../../../core/services/i18n.service";
import {getFieldTypeOperatorDict, getFilterOperatorDict, getMeasureFuncDict} from "../../../../utils/dictionary";
import {FormGroup} from "@angular/forms";
import {Subscription} from "rxjs";
import {Func} from "../../../../../interface/base";
import {distinctUntilChanged} from "rxjs/operators";
import {getFuncDimRules} from "../../../../utils/form";
import {InputBoolean} from "ng-zorro-antd";

@Component({
  selector: 'app-cohort-measure-form',
  templateUrl: './cohort-measure-form.component.html',
  styleUrls: ['./cohort-measure-form.component.less']
})
export class CohortMeasureFormComponent extends TtI18nBase implements OnInit, OnDestroy {

  @Input() conditionForm: FormGroup;
  @Input() tableId: string | number;
  @Input() @InputBoolean() disableActivity: boolean;
  Func = Func;
  funcMap = getMeasureFuncDict();
  operatorMap = getFilterOperatorDict();
  numberTypeOperators = getFieldTypeOperatorDict().int.map(i => i.alias);
  dimFilters = [];
  measureFunc = Object.keys(Func).map((k) => ({label: k, value: Func[k]}));
  operatorOpts = this.createOperatorOptions();
  subs: Subscription[] = [];

  constructor(
    protected i18nService: I18nService
  ) {
    super(i18nService)
  }

  get isMultiVal() {
    const op = this.conditionForm.get('operator')?.value
    return ['not_in', 'in'].includes(op)
  }

  ngOnInit(): void {
    this.watchFuncChange();
    if (this.disableActivity) {
      this.measureFunc = this.measureFunc.filter(i => i.value !== Func.Activity)
    }
  }

  ngOnDestroy() {
    while (this.subs.length) {
      this.subs.shift().unsubscribe();
    }
  }

  watchFuncChange() {
    this.subs.push(
      this.conditionForm.get('func').valueChanges
        .pipe(distinctUntilChanged())
        .subscribe(v => {
          this.dimFilters = [getFuncDimRules(v)]
        })
    )
  }

  createOperatorOptions () {
    return Object.keys(this.operatorMap).map((k) => ({label: k, value: this.operatorMap[k]}))
      .filter(i => this.numberTypeOperators.includes(i.label))
  }

}
