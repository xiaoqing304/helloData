import {
  ChangeDetectionStrategy,
  Component,
  ElementRef,
  EventEmitter,
  Input, OnChanges,
  OnInit,
  Output, SimpleChanges,
  ViewChild
} from '@angular/core';
import {InputBoolean, NzTooltipDirective} from "ng-zorro-antd";
import {CommonService} from "../../../core/services/common.service";
import {Column, DataSource} from "../../tt-chart/chart";
import {dateMoment, dateStringFormatter} from "../../tt-chart/chart/utils";
import {formatNumber} from "../../utils/unit";
import {calculateColor} from "../../utils/color";
import {equalObj} from "../../utils/generator";
import {ChartState, ChartStyle} from "../../../interface/base";
import pick from 'lodash/pick'

interface DataRowCell {
  value: number
  tooltip: string
  styles: any
  text: string
  subText: string
}

interface TableInfo {
  headers: (Column & {alias: string})[]
  data: DataRowCell[][]
  max: number
  min: number
}

@Component({
  changeDetection: ChangeDetectionStrategy.OnPush,
  selector: 'app-retention-matrix',
  templateUrl: './retention-matrix.component.html',
  styleUrls: ['./retention-matrix.component.less']
})
export class RetentionMatrixComponent implements OnInit, OnChanges {
  toolTipPosition = {left: '0', top: '0', width: '0', height: '0'};
  toolTipVisible = false;
  toolTipTitle = '';
  tableInfo: TableInfo = {
    headers: [],
    data: [],
    max: 1,
    min: 0
  };
  dataMap = new Map();
  groupFirstRow = new Set();
  showTimer: any;
  columnWidth = 120
  checked: Record<string, any>[] = [];
  dimCols: string[] = [];
  collapseData: Record<string, any>[] = [];

  private data: DataSource
  @Input() state: ChartState;
  @Input() chartStyle: ChartStyle;
  @Output() stateChange = new EventEmitter<ChartState>();
  @Input() set dataSource(v: DataSource) {
    this.data = v;
    if (v) {
      this.createRetentionList();
    }
  }get dataSource() {
    return this.data
  };
  @Input() @InputBoolean() allowCheck: boolean;
  @Input() endTime: string;
  @ViewChild(NzTooltipDirective, {static: false}) toolTip: NzTooltipDirective;

  constructor(
    private elementRef: ElementRef,
    private commonService: CommonService
  ) { }

  get bgImg() {
    return this.commonService.userImgBase64;
  }

  get unit() {
    return this.dataSource.timeWindow === 3600 * 1000 * 24 ? '日' : '小时'
  }

  get formatStr() {
    return this.dataSource.timeWindow === 3600 * 1000 * 24 ? 'YYYY-MM-DD' : 'MM-DD HH:mm'
  }

  ngOnInit(): void {
    this.initState();
  }
  ngOnChanges(changes: SimpleChanges) {
    if (changes.hasOwnProperty('state')) {
      this.initState();
    }
    if (changes.hasOwnProperty('chartStyle') && changes.chartStyle.previousValue?.retentionReverse !== changes.chartStyle.currentValue?.retentionReverse) {
      this.createRetentionList();
    }
  }

  isChecked(row: any[]) {
    const record = this.dataMap.get(row);
    return this.checked.some(i => equalObj(i, record, this.dimCols));
  }

  isDisCheckRow(row: any[]) {
    const record = this.dataMap.get(row);
    return dateMoment(record.time).isSame(this.endTime, 'day')
  }
  checkedChange(row: any[], checked: boolean) {
    const record = this.dataMap.get(row);
    const index = this.checked.findIndex(i => equalObj(i, record, this.dimCols));
    if (checked && index < 0) {
      this.checked.push(record)
    } else if (!checked && index >= 0){
      this.checked.splice(index, 1);
    }
    this.emitStateChange()
  }
  isCollapsed(row: any) {
    const record = this.dataMap.get(row);
    const cols = this.dimCols.filter(i => i !== 'time');
    return this.collapseData.some(i => equalObj(i, record, cols));
  }

  collapseChange(row: any) {
    const record = this.dataMap.get(row);
    const cols = this.dimCols.filter(i => i !== 'time');
    const index = this.collapseData.findIndex(i => equalObj(i, record, cols));
    if (index < 0) {
      this.collapseData.push(record)
    } else {
      this.collapseData.splice(index, 1);
    }
    this.emitStateChange()
  }

  emitStateChange() {
    const checked = this.checked.map(i => pick(i, this.dimCols))
    const collapsed = this.collapseData.map(i => pick(i, this.dimCols.filter(i => i !== 'time')))
    this.stateChange.emit({...this.state, checked, collapsed})
  }

  initState() {
    const {checked, collapsed} = this.state || {};
    this.checked = checked || [];
    this.collapseData = collapsed || [];
  }

  mouserLeaveHandler(ev) {
    clearTimeout(this.showTimer);
    this.toolTipVisible = false;
    this.toolTipPosition = {left: '0', top: '0', width: '0', height: '0'};
  }

  mouserEnterHandler(ev) {
    const el = ev.target.dataset.title ? ev.target : ev.target.parentNode.dataset.title ? ev.target.parentNode : null;
    this.toolTipTitle = el?.dataset.title || '';
    clearTimeout(this.showTimer);
    if (!this.toolTipTitle) {
      return;
    }
    const {left, top, width, height} = el.getBoundingClientRect();
    this.toolTipPosition = {
      left: left + 'px',
      top: top + 'px',
      width: width + 'px',
      height: height + 'px'
    };
    this.showTimer = setTimeout(() => {
      this.toolTipVisible = true;
      if (this.toolTip) {
        this.toolTip.show();
        this.toolTip.updatePosition();
      }
    }, 500);
  }

  clickTd(x, y) {

  }

  createRetentionList() {
    const dimCols = this.dataSource.columns.filter(i => i.type === 'Dimension' && i.dataType !== 'Linear');
    this.dimCols = dimCols.map(i => i.name);
    const preDimension = dimCols.filter(i => i.dataType !== 'Date');
    const renderColumns = this.dataSource.columns
      .filter(i => !preDimension.includes(i))
    this.tableInfo.headers = renderColumns.map((i, idx) => ({...i, alias: !idx ? '' : +i.name >= 0 ? '第' + i.name + this.unit : i.name}));
    const startKey = this.dataSource.columns.find(i => i.dataType === 'Linear').name;
    const startValues = this.dataSource.columnValues[startKey];
    const max = Math.max(...startValues)
    const groups: Record<string, any[]> = {};
    this.dataMap.clear();
    this.dataSource.data.forEach(item => {
      const row: DataRowCell[] = []
      this.dataMap.set(row, item)
      renderColumns.forEach((col, i) => {
        const value = item[col.name];
        const valueStr = formatNumber(value);
        const rate = i > 1 && value && item[startKey] ? formatNumber(value / item[startKey] * 100) + '%' : '';
        const curDate = dateMoment(item.time).add(((+col.name >= 0 ? +col.name : 0) - 1) * this.dataSource.timeWindow)
        const dateStr = curDate.format(this.formatStr) + '当' + this.unit;
        if (!curDate.isBefore(this.endTime)) {
          row.push({
            value,
            tooltip: '',
            styles: {
              "width": this.columnWidth + "px",
              "background": 'transparent'
            },
            text: '',
            subText: ''
          })
        } else if (col.name === 'time') {
          const date = dateMoment(item.time - this.dataSource.timeWindow).format(this.formatStr);
          const group = preDimension.map(i => i.labelFormat ? i.labelFormat(item[i.name]) : item[i.name]).join(' ');
          row.push({
            value: value,
            tooltip: null,
            styles: {
              "width": this.columnWidth + "px",
              "background": 'transparent'
            },
            text: group ? group : date,
            subText: group ? date : ''
          })
        } else {
          row.push({
            value: value,
            tooltip: `${dateStr}\n${valueStr}${rate ? '(' + rate + ')' : ''}`,
            styles: {
              "width": this.columnWidth + "px",
              "background": !(value > 0) ? 'transparent' : calculateColor('#1b74da', '#00f', value / max)
            },
            text: col.labelFormat ? col.labelFormat(value) : valueStr,
            subText: rate
          })
        }
      })
      const groupKey = preDimension.map(i => item[i.name]).join('-');
      const data = groups[groupKey] = groups[groupKey] || [];
      data.push(row)
    })
    const footer = renderColumns.map((col, i) => ({
      value: col.name,
      styles: {
        "width": this.columnWidth + "px",
        "background": 'transparent'
      },
      text: !i ? '' : +col.name >= 0 ? '第' + col.name + this.unit : col.name
    }))
    const list = Object.values(groups).flatMap(v => {
      v = this.chartStyle?.retentionReverse ? v.concat().reverse() : v
      this.groupFirstRow.add(v[0]);
      return v
    });
    list.push(footer)
    this.tableInfo.data = list;
    setTimeout(() => {
      const el = this.elementRef.nativeElement as HTMLElement;
      el.scrollTo(0, el.scrollHeight)
    })
  }
}


