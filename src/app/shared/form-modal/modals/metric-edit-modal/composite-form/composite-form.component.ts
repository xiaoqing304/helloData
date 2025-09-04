import {ChangeDetectorRef, Component, ElementRef, forwardRef, Input, OnInit, ViewChild} from '@angular/core';
import {MetricService} from "../../../../../core/services/metric.service";
import {matchStringFilterSort} from "../../../../utils/form";
import {CdkVirtualScrollViewport} from "@angular/cdk/scrolling";
import {NG_VALUE_ACCESSOR} from "@angular/forms";
import {NzDropDownDirective} from "ng-zorro-antd";

const operators = ['(', ')', '+', '-', '*', '/']

@Component({
  selector: 'app-composite-form',
  templateUrl: './composite-form.component.html',
  styleUrls: ['./composite-form.component.css'],
  providers: [
    {
      provide: NG_VALUE_ACCESSOR,
      useExisting: forwardRef(() => CompositeFormComponent),
      multi: true
    }]
})
export class CompositeFormComponent implements OnInit {

  inputValue = '';
  options = [];
  metrics = [];
  expression = '';
  dropVisible = false;
  metricList = [];
  filterList = []
  maxHeight = 0;
  focusIndex = 0;
  scrollStartIdx = 0;
  scrollEndIdx = -1;
  inputEls = [];
  errorInput = false;
  insertIdx: number = 0;
  disabled = false

  @Input() limit = 2
  @Input() tableID: number
  @ViewChild(NzDropDownDirective) dropDown: NzDropDownDirective;
  @ViewChild(CdkVirtualScrollViewport) cdkVSViewport: CdkVirtualScrollViewport;
  @ViewChild('inputEl') inputEl: ElementRef;

  constructor(
    ref: ElementRef,
    private metricService: MetricService,
    private cdr: ChangeDetectorRef
  ) {
  }

  onChange: (value) => void = () => {
  }
  onTouched: () => void = () => {
  }

  writeValue(value: { expression: string, metrics: any[] }): void {
    console.log('writeValue:', value)
    // 上层form赋值
    value = value || {expression: '', metrics: []}
    this.expression = value.expression;
    this.metrics = value.metrics.every(i => typeof i !== 'object') && this.metricList.length ?
      value.metrics.map(id => this.metricList.find(i => i.id === id)) : value.metrics;
    this.inputEls = this.expression.split(/([\+\-\*\/\(\)])/g)
      .filter(i => i)
      // @ts-ignore
      .map(i => !operators.includes(i) ? this.getMetricName(this.metrics[i.slice(1) - 1]) : i)
    this.inputValue = this.inputEls.join(' ')
  }

  registerOnChange(fn: (value: string | string[]) => void): void {
    this.onChange = fn;
  }

  registerOnTouched(fn: () => void): void {
    this.onTouched = fn;
  }

  setDisabledState(isDisabled: boolean): void {
    this.disabled = isDisabled;
  }


  ngOnInit() {
    this.fetchMetricList()
  }

  onInput(ev) {
    // console.log(this.inputEls)
    if (ev.inputType === 'insertFromPaste') {
      const arr = ev.target.value.split(' ').filter(i => i);
      const m = []
      if (arr.every(i => {
        return operators.includes(i) || this.metricList.find(ii => {
          if (ii.name === i) {
            m.push(ii)
            return true
          } else {
            return false
          }
        })
      })) {
        this.inputEls = arr
        this.metrics = m
        this.hideDrop()
        return;
      } else {
        this.errorInput = true
      }
    }
    const opIdx = ev.target.selectionStart - 1
    const val = ev.target.value
    if (!val) {
      this.inputEls = [];
      this.metrics = [];
    }
    const filterVal = this.getFilterStr(val).trim()
    this.insertIdx = this.updateInsetOps(opIdx, val)
    if (operators.includes(ev.data)) {
      this.inputEls.splice(this.insertIdx, 0, ev.data)
      this.inputValue = this.inputEls.join(' ') + ' '
      return
    }
    if (filterVal && !this.dropVisible) {
      this.dropVisible = true
    }
    this.filterSort(filterVal)

  }

  updateInsetOps(ops, val) {
    let str = val.slice(ops + 1);
    let idx = 0;
    this.inputEls.forEach(i => {
      if (str.includes(i)) {
        str = str.replace(i, '')
        idx++
      }
    });
    return this.inputEls.length - idx
  }

  getFilterStr(val: string = '') {
    const els = [...this.inputEls];
    let str = val;
    let insert = 0;
    let pos = 0;
    const left = [];
    const right = [];
    while (els.length) {
      const curStr = els.shift();
      const match = str.match(new RegExp(this.charToUnicode(curStr) + '\s?'))
      if (match) {
        if (match.index >= pos) {
          right.push(match[0])
        } else {
          left.push(match[0])
        }
        pos = match.index
        str = str.replace(match[0], '')
      } else {
        insert = right.join('').length
      }
    }
    this.inputEls = left.concat(right).map(i => i.trim());
    this.metrics = this.inputEls.filter((v, i) => !operators.includes(v) && this.inputEls.indexOf(v) === i)
      .map(i => this.metricList.find(ii => ii.name === i))
    return str
  }

  onFocus(ev) {
    this.showDrop();
  }

  onBlur(ev) {
    // this.hideDrop();
    this.validate();
    this.setValues()
  }

  setValues() {
    this.metrics = this.inputEls.filter((v, i) => this.inputEls.indexOf(v) === i && !operators.includes(v))
      .map(k => this.metricList.find(item => item.name === k))
    this.expression = this.inputEls.map(el => {
      if (!operators.includes(el)) {
        return '$' + (this.metrics.findIndex(ii => ii.name === el) + 1)
      } else {
        return el
      }
    }).join('');
    this.onChange({expression: this.expression, metrics: this.metrics})
    this.onTouched();
  }

  onKeyDown(ev) {
    switch (ev.keyCode) {
      case 38: // up
        ev.preventDefault()
        this.moveUp();
        break;
      case 40: // down
        ev.preventDefault()
        this.moveDown();
        break;
      case 13: // enter
        this.enterConfirm();
        break;
      case 8: // delete
              // this.deleteVal(ev);
        break;
      case 32: // Space
        this.inputSpace(ev);
        break;
    }
  }

  onMouseUp(ev) {
    console.log(ev)
  }

  onScrollIdx(val) {
    this.scrollStartIdx = val
    this.scrollEndIdx = val + 300 / 32 | 0
  }

  inputSpace(ev) {
    const pos = ev.target.selectionStart;
    const val = ev.target.value;
    if (val.slice(pos - 2, pos - 1).trim()) {
      const v = this.getFilterStr(val)
      const m = this.filterList.find(i => i.name === v.trim())
      if (m) {
        this.setMetric(m);
        this.hideDrop()
      }
    }
  }

  clickItem(item, ev: MouseEvent) {
    if (ev) {
      ev.stopPropagation();
    }
    this.setMetric(item)
    this.inputEl.nativeElement.focus()
    setTimeout(() => {
      this.hideDrop()
    })
  }

  onVisibleChange(ev) {
    if (!ev) {
      this.hideDrop()
    }
  }

  moveUp() {
    if (this.focusIndex < this.scrollStartIdx || this.focusIndex > this.scrollEndIdx) {
      this.focusIndex = this.scrollEndIdx
    } else {
      if (this.focusIndex === 0) {
        this.focusIndex = this.filterList.length - 1
        this.cdkVSViewport.scrollToIndex(this.focusIndex)
      } else {
        if (this.focusIndex === this.scrollStartIdx) {
          this.cdkVSViewport.scrollToIndex(this.scrollStartIdx - 1)
        }
        this.focusIndex--
      }
    }
  }

  moveDown() {
    if (this.focusIndex < this.scrollStartIdx || this.focusIndex > this.scrollEndIdx) {
      this.focusIndex = this.scrollStartIdx
    } else {
      if (this.focusIndex === this.filterList.length - 1) {
        this.focusIndex = 0
        this.cdkVSViewport.scrollToIndex(this.focusIndex)
      } else {
        if (this.focusIndex === this.scrollEndIdx - 1) {
          this.cdkVSViewport.scrollToIndex(this.scrollStartIdx + 1)
        }
        this.focusIndex++
      }
    }
  }

  enterConfirm() {
    if (this.focusIndex >= this.scrollStartIdx && this.focusIndex <= this.scrollEndIdx && this.filterList[this.focusIndex]) {
      this.setMetric(this.filterList[this.focusIndex])
    }
  }

  setMetric(metric) {
    this.inputEls.splice(this.insertIdx, 0, metric.name)
    this.metrics = this.inputEls.filter((v, i) => !operators.includes(v) && this.inputEls.indexOf(v) === i)
      .map(i => this.metricList.find(ii => ii.name === i))
    this.inputValue = this.inputEls.join(' ') + ' '
    this.hideDrop()
    this.errorInput = false
    this.setCaretPosition(this.inputEls.reduce((prev, cur, i) => i <= this.insertIdx ? prev + cur.length + 1 : prev, 0))
    this.validate()
  }

  validate() {
    if (this.inputValue.trim() !== this.inputEls.join(' ').trim()) {
      this.errorInput = true
      return
    }
    if (
      operators.includes(this.inputEls[0]) && this.inputEls[0] !== '(' ||
      operators.includes(this.inputEls[this.inputEls.length - 1]) && this.inputEls[this.inputEls.length - 1] !== ')'
    ) {
      this.errorInput = true
      return
    }
    let hasL, hasR;
    for (let i = 0; i < this.inputEls.length; i++) {
      const e = this.inputEls[i];
      if (!operators.includes(e) && this.inputEls[i + 1] && !operators.includes(this.inputEls[i + 1])) {
        this.errorInput = true
        return
      }
      if (e === '(') {
        hasL = true
        if (!this.inputEls[i + 1] || operators.includes(this.inputEls[i + 1])) {
          this.errorInput = true
          return
        }
      }
      if (e === ')') {
        hasR = true
        if (!this.inputEls[i - 1] || operators.includes(this.inputEls[i - 1])) {
          this.errorInput = true
          return
        }
      }
    }
    if (hasL !== hasR) {
      console.log(5)
      this.errorInput = true
      return
    }
    try {
      eval(this.inputEls.map(i => operators.includes(i) ? i : 1).join(''))
    } catch (e) {
      console.log(e)
      this.errorInput = true
      return
    }
    this.errorInput = false
    return true
  }

  fetchMetricList() {
    this.metricService.listMetrics({
      fetch_all: 1,
      table_id: 1
    }).subscribe(v => {
      this.metricList = (v as any[]).filter(i => i.name && i.table_id === this.tableID && i.type !== 'per_actor_metric');
      this.filterList = this.metricList;
      if (this.metrics.every(i => typeof i !== 'object')) {
        const metrics = this.metrics.map(id => this.metricList.find(i => i.id === id))
        this.writeValue({expression: this.expression, metrics})
      }
      this.measureMaxHeight()
    });
  }

  filterSort(val) {
    if (this.metrics.length >= this.limit) {
      this.filterList = this.metrics
      this.measureMaxHeight()
      this.resetStatus()
      return
    }
    this.filterList = matchStringFilterSort(this.metricList, val, item => item.name || '')
    this.measureMaxHeight()
    this.resetStatus()
  }

  measureMaxHeight() {
    const height = this.filterList.length * 32;
    this.maxHeight = this.filterList.length ? height : 80;
  }

  hideDrop() {
    this.dropVisible = false;
    this.resetStatus()
  }

  showDrop() {
    this.dropVisible = true;
    this.cdkVSViewport.checkViewportSize()
    this.dropDown.ngAfterViewInit()
  }

  resetStatus() {
    this.focusIndex = 0;
    setTimeout(() => {
      this.cdkVSViewport.scrollToIndex(0)
    }, 200)
  }

  getMetricName(i) {
    if (!i || typeof i !== 'object') return i
    return i.name
  }

  setCaretPosition(pos) {
    setTimeout(() => {
      const ctrl = this.inputEl.nativeElement
      if (ctrl.setSelectionRange) {
        ctrl.focus();
        ctrl.setSelectionRange(pos, pos);

      } else if (ctrl.createTextRange) {
        var range = ctrl.createTextRange();
        range.collapse(true);
        range.moveEnd('character', pos);
        range.moveStart('character', pos);
        range.select();
      }
    })
  }

  charToUnicode(str) {
    let temp;
    let r = '';

    for (let val of str) {
      temp = val.codePointAt(0).toString(16);

      while (temp.length < 4)
        temp = '0' + temp;

      r += '\\u' + temp;
    }
    ;

    return r;
  }
}
