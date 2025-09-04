import {Component, Input, OnChanges, OnInit, SimpleChanges} from '@angular/core';
import {Func, TableField} from "../../../../interface/base";
import debounce from 'lodash/debounce';
import {
  createLogicFilterGroup, patchFilterForm,
  tableFieldCompareWith,
  tableFieldsToParams,
  validateForm
} from "../../../../shared/utils/form";
import {TrackServerReqService} from "../../../../core/services/track-server-req.service";
import {FormArray, FormBuilder, FormControl, FormGroup, Validators} from "@angular/forms";
import {CdkDragDrop, moveItemInArray} from "@angular/cdk/drag-drop";
import {
  ExpressionCell, forEachExpCells,
  getExpressionVarToken, letterToNum, numToLetter,
  parseExpression,
  parseExpressionToCell
} from "../../../../shared/utils/experssion";
import {map} from "rxjs/operators";
import {Calculation, CalculationMetricCell} from "../../../../interface/track-meta";
import {getMeasureFuncDict, swapEnumKV} from "../../../../shared/utils/dictionary";

@Component({
  selector: 'app-calculation-formula',
  templateUrl: './calculation-formula.component.html',
  styleUrls: ['./calculation-formula.component.less']
})
export class CalculationFormulaComponent implements OnInit, OnChanges {

  @Input() metric: Calculation;
  form: FormGroup;
  rootCell: ExpressionCell;

  constructor(
    private fb: FormBuilder,
    private tsr: TrackServerReqService
  ) {
    this.form = this.fb.group({
      expression: ['A', (control: FormControl) => Validators.required(control) || (this.validExpression(control.value) ? null : {invalid: true})],
      metrics: this.fb.array([
        this.createMetricGroup(0)
      ]),
      operators: this.fb.array([])
    })

    this.updateRender();
  }

  get tableId() {
    return this.tsr.currentApp.factTableId
  };

  ngOnInit(): void {
  }

  ngOnChanges(changes: SimpleChanges) {
    if (changes.hasOwnProperty('metric')) {
      this.setForm()
    }
  }

  get metrics() {
    return this.form.get('metrics') as FormArray;
  }

  get operators() {
    return this.form.get('operators') as FormArray;
  }

  get expression() {
    return this.form.get('expression') as FormControl
  }

  createMetricGroup(i: number) {
    return this.fb.group({
      id: [null],
      metric_type: ['custom_metric'],
      name: [numToLetter(i)],
      aggregator: this.fb.group({
        func: ['Count Events', Validators.required],
        dim: [null, (control: FormControl) => {
          const func = control?.parent?.get('func');
          if (func && func.value && func.value !== 'Count Events' && control.dirty && !control.value) {
            return {required: true}
          }
          return null
        }],
        percent_num: [null],
        aggregator_title: ['']
      }),
      filter: createLogicFilterGroup(this.fb),
      description: [''],
      table: [{id: this.tsr.currentApp.factTableId}],
      time_override: [null],
      time_offset: [null],
      actor: [null],
      has_fraction: [false],
    })
  }

  setForm() {
    console.log(this.metric)
    this.metrics.clear();
    if (this.metric) {
      const funcMap = getMeasureFuncDict(true)
      let exp = this.metric.expression;
      this.metric.metrics.forEach((item, i) => {
        exp = exp.replace(new RegExp(`\\$${i + 1}`, 'g'), item.name)
        item.aggregator.percent_num = item.aggregator?.percent_num?.[0];
        // @ts-ignore;
        item.aggregator.func = item.aggregator.activity_granularity ? 'Activity' :
          Object.keys(funcMap).find(key => funcMap[key] === item.aggregator.func)
        const group = this.createMetricGroup(i);
        this.metrics.push(group)
        patchFilterForm(this.fb, group.get('filter.child_filters') as FormArray, item.filter?.child_filters || [])
      });
      this.form.reset({
        expression: exp,
        metrics: this.metric.metrics,
        operators: []
      })
    } else {
      this.form.reset({
        expression: 'A',
        metrics: [],
        operators: []
      })
      this.metrics.push(this.createMetricGroup(0))
    }
    this.updateRender();
  }

  addGroup() {
    const idx = this.metrics.length ? Math.max(...this.metrics.getRawValue().map(i => letterToNum(i.name))) + 1 : 0;
    this.metrics.push(this.createMetricGroup(idx))
    if (this.metrics.length > 1) {
      this.operators.push(this.fb.control('/'))
      this.expression.setValue(this.rootCell.toString().slice(1, -1) + ' / ' + numToLetter(idx))
    } else {
      this.expression.setValue(this.metrics.getRawValue()[0].name)
    }
    this.updateRender();
  }

  validExpression = (exp: string) => {
    try {
      parseExpressionToCell(exp)
      console.log("Valid Exp", exp)
      const metrics = this.metrics.getRawValue();
      return Array.from(new Set(getExpressionVarToken(exp))).every(i => {
        if (/^\d+$/.test(i)) {
          return true;
        }
        return metrics.some(ii => ii.name === i);
      });
    } catch (e) {
      return false;
    }
  }

  updateRender() {
    this.rootCell = new ExpressionCell(null, true)
    this.operators.clear();
    const cells = parseExpressionToCell(this.expression.value)
    const formGroups = [...this.metrics.controls] as FormGroup[];
    forEachExpCells(cells, (item, parent, index) => {
      if (!item.isOperator) {
        const idx = formGroups.findIndex(i => i.value.name === item.str);
        if (idx >= 0) {
          item.group = formGroups[idx];
          formGroups.splice(idx, 1)
        }
      } else {
        const control = this.fb.control(item.str);
        this.operators.push(control)
        item.control = control;
      }
    })
    formGroups.forEach(item => {
      this.metrics.removeAt(this.metrics.controls.indexOf(item))
    })
    this.rootCell.children = cells;
  }

  compareWith(a, b) {
    return tableFieldCompareWith(a, b)
  }

  submit() {
    return validateForm(this.form).pipe(map(v => {
      console.log(this.form, v);
      if (v) {
        return this.getParams();
      } else {
        return false
      }
    }))
  }

  getParams() {
    const {operators, ...values} = this.form.getRawValue();
    let exp = values.expression;
    const dict = getMeasureFuncDict();
    values.metrics.forEach((item: CalculationMetricCell, i: number) => {
      exp = exp.replace(new RegExp(item.name, 'ig'), `$${i + 1}`)
      item.aggregator.func = dict[item.aggregator.func];
      // @ts-ignore
      item.aggregator.dim = item.aggregator.dim || {};
      item.aggregator.percent_num = item.aggregator.percent_num ? [item.aggregator.percent_num] : [];
    })
    values.expression = exp
    return values;
  }

  drop(event: CdkDragDrop<any[]>) {
    const arr = this.metrics;
    moveItemInArray(
      arr.controls,
      event.previousIndex,
      event.currentIndex
    );
    arr.patchValue(arr.controls.map(i => i.value))
  }

  onBlur() {
    if (this.validExpression(this.expression.value)) {
      this.updateRender();
    }
  }

  cellChange = debounce((ev: any) => {
    const exp = this.rootCell.toString().slice(1, -1)
    this.expression.setValue(exp);
  }, 100)

  onDelete(cell: ExpressionCell) {
    const i = this.rootCell.children.indexOf(cell);
    if (i >= 0) {
      this.rootCell.children.splice(i, 1);
    }
    if (cell.group) {
      const idx = this.metrics.controls.indexOf(cell.group);
      let exist = false;
      forEachExpCells(this.rootCell.children, item => {
        if (item.str === cell.str) {
          item.group = cell.group;
          exist = true;
        }
      })
      if (!exist && idx >= 0) {
        this.metrics.removeAt(idx);
      }
    }
    this.cellChange(cell);
  }
}
