import { Component, Input, OnDestroy, OnInit } from '@angular/core';
import { getDimensionType, getMeasureFuncDict } from "../utils/dictionary";
import { FormBuilder, FormGroup } from "@angular/forms";
import { CommonService} from "../../core/services/common.service";
import { isNumberType } from '../utils/unit';
import { distinctUntilChanged, map } from "rxjs/operators";
import { Subscription } from "rxjs";
import { InputBoolean } from "ng-zorro-antd";
import { tableFieldCompareWith, tableFieldsToParams } from "../utils/form";
import {TtI18nBase} from "../i18n/tt-i18n.base";
import {I18nService} from "../../core/services/i18n.service";
import {TableField} from "../../interface/base";

interface AggregatorParams {
  identifier: number,
  type: string,
  alias: string
}

@Component({
  selector: 'measure-form-group',
  templateUrl: './measure-form-group.component.html',
  styleUrls: ['./measure-form-group.component.css']
})
export class MeasureFormGroupComponent extends TtI18nBase implements OnInit, OnDestroy {

  private _tableId = ''
  private _actorKey = ''
  @Input() formGroup: FormGroup;
  @Input() @InputBoolean() notPerActor: boolean;
  @Input() @InputBoolean() nzDisabled: boolean;
  @Input() @InputBoolean() isCalculation: boolean;
  @Input()
  set actorKey(val) {
    this._actorKey = val
  }
  @Input()
  set tableId(val) {
    this._tableId = val
    this.getDimension()
  }

  get actorKey() {
    return this._actorKey
  }
  get tableId() {
    return this._tableId
  }

  constructor(
    private fb: FormBuilder,
    private commonService: CommonService,
    protected i18nService: I18nService
  ) {
    super(i18nService);
  }

  timeKey: TableField;
  dimensions: TableField[] = [];
  measureValueOptions = []
  dimsFilterFunctions = []
  subscriptions: Subscription[] = []
  measureFuncDict = getMeasureFuncDict(true);
  measureFuncList: string[];

  ngOnInit() {
    this.measureFuncList = Object.keys(this.measureFuncDict)
      .filter(i => this.notPerActor ? i !== 'Activity' : i !== 'Percentile').filter(i => this.isCalculation ? i !== 'Average' : i);
    console.log(this.measureFuncDict, this.formGroup.getRawValue())
    this.formRepair()
    this.watchValueChange()
  }
  ngOnDestroy(): void {
    while (this.subscriptions.length) {
      this.subscriptions.shift().unsubscribe()
    }
  }

  getFormParams() {
    const { func, dim, activity_granularity, aggregator_title, percent_num } = this.formGroup.getRawValue()
    const result: { [k: string]: any } = {
      func: this.measureFuncDict[func],
      dim: <AggregatorParams>tableFieldsToParams(dim),
      aggregator_title,
    }
    if (func === 'Activity') {
      result.activity_granularity = activity_granularity
    }
    if (func === 'Percentile') {
      result.percent_num = [percent_num]
    }
    return result
  }

  watchValueChange() {
    const func = this.formGroup.get('func').valueChanges.pipe(
      distinctUntilChanged()
    ).subscribe(value => {
      this.setDimensionOptions(value)
      if (value === 'Activity') {
        this.formGroup.patchValue({ dim: this.timeKey })
      }
    })
    const activity = this.formGroup.get('activity_granularity').valueChanges.pipe(
      distinctUntilChanged()
    ).subscribe(value => {
      this.setAggregatorTitle()
    })
    const dim = this.formGroup.get('dim').valueChanges.pipe(
      distinctUntilChanged(
        (a, b) => this.compareWith(this.timeKey, b) || this.compareWith(a, b)
      )
    ).subscribe(value => {
      this.setAggregatorTitle()
    })
    this.subscriptions = [func, activity, dim]
  }

  setAggregatorTitle() {
    let { func, dim, activity_granularity } = this.formGroup.getRawValue()
    if (func === 'Activity') {
      this.formGroup.get('aggregator_title').setValue(`${func} ${activity_granularity}`)
    } else {
      this.formGroup.get('aggregator_title')
        .setValue(func === 'Count Events' ? `${func} ${dim && dim.alis}` : func)
    }
  }

  formRepair() {
    const keys = ['activity_granularity', 'aggregator_title', 'dim', 'func', 'percent_num']
    keys.forEach(key => {
      if (!this.formGroup.get(key)) {
        const control = this.fb.control('')
        this.formGroup.setControl(key, control)
      }
    })
  }

  getDimension() {
    if (this.tableId) {
      this.commonService.getDimensionCache({ table_id: this.tableId })
        .subscribe(v => {
          this.dimensions = v
          this.timeKey = v.find(i => i.time_key)
          const { func, activity_granularity } = this.formGroup.value
          if (func) {
            this.setDimensionOptions(func)
            if (func === 'Activity') {
              this.formGroup.patchValue({ dim: this.timeKey })
              if (activity_granularity) this.setAggregatorTitle()
            }
          }
        })
    } else {
      this.dimensions = []
      this.timeKey = null
    }
  }

  setDimensionOptions(value: string) {
    switch (value) {
      case '':
      case 'Count Events':
        this.measureValueOptions = [];
        break;
      case 'Activity':
        this.measureValueOptions = ['Hours', 'Days', 'Weeks'];
        break;
      case 'Count Unique':
        this.dimsFilterFunctions = [(field: TableField) => !this.compareWith(field, this.actorKey) && field.field_type !== 'predefine_filter']
        // this.measureValueOptions = this.dimensions.filter(x => !this.compareWith(x, this.actorKey));
        break;
      case 'Percentile':
        this.dimsFilterFunctions = [i => (i.aggregable && isNumberType(i.data_type)) || ['funnel', 'metric'].includes(getDimensionType(i.field_type))];
        break;
      default:
        this.dimsFilterFunctions = [
          (field: TableField) => field.aggregable && isNumberType(field.data_type) ||
            ['funnel', 'metric'].includes(getDimensionType(field.field_type))
        ]
        // this.measureValueOptions = this.dimensions.filter(
        //   field => field.aggregable && isNumberType(field.data_type) ||
        //     ['funnel', 'metric'].includes(getDimensionType(field.field_type))
        // )
    }

  }

  getDimensionType(field: string | TableField) {
    return getDimensionType(typeof field === "string" ? field : field.field_type)
  }

  measureValueOptionsFormatter(item) {
    return typeof item === 'string' ?
      {
        nzLabel: item,
        nzValue: item
      } :
      {
        nzLabel: item && item.alias,
        nzValue: item
      }
  }
  compareWith(a, b) {
    return tableFieldCompareWith(a, b)
  }
}
