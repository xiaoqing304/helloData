import {Component, HostBinding, Input, OnInit} from '@angular/core';
import {DataSource} from "../../tt-chart/chart";
import {formatNumber} from "../../utils/unit";
import {dateMoment} from "../../tt-chart/chart/utils";

interface DataItem {
  value: number;
  str: string;
  date: string;
  alias: string;
  desc: string;
}

@Component({
  selector: 'app-number-card',
  templateUrl: './number-card.component.html',
  styleUrls: ['./number-card.component.less']
})
export class NumberCardComponent implements OnInit {

  values: DataItem[] ;
  current: DataItem;
  compare: DataItem;
  percent: DataItem;
  private data: DataSource;
  @HostBinding('class.is-compare') get isCompare() {
    return !!this.percent?.str
  }
  @Input() set dataSource(v: DataSource) {
    if (v !== this.data) {
      this.data = v;
      this.update();
    }
  };
  get dataSource() {
    return this.data
  }
  constructor() { }

  ngOnInit(): void {
  }

  update() {
    const cols = this.dataSource.columns.filter(i => i.axis === 'y');
    const dataItem = this.dataSource.data[0];
    this.values = cols.map((i, idx) => {
      const val = dataItem?.[i.name];
      const date = dateMoment(dataItem.time).add(+this.dataSource.columnValues.timeCompare?.[idx])
      return {
        date: date.clone().subtract(this.dataSource.timeWindow).format('YYYY/MM/DD HH:mm:ss') + ' ~ ' + date.format('YYYY/MM/DD HH:mm:ss'),
        alias: (i.name === 'value' ? this.dataSource.columnValues.measure?.[0] : i.alias) || i.name,
        value: val,
        str: i.labelFormat ? i.labelFormat(val, 'chart', dataItem) : formatNumber(val),
        desc: i.state?.desc
      }
    })
    console.log(this.dataSource, this.values);
    const [current, compare, percent] = this.values;
    this.current = current;
    this.compare = compare;
    this.percent = percent;
  }

  formatNumber(val) {
    return formatNumber(Math.abs(val))
  }
}
