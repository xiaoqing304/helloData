import {Chart} from '@antv/g2';
import EventEmitter from 'events';
import {Column, DataSource, PartitionData} from '../interface';
import DataSet from "@antv/data-set";
import {getFieldsValues} from "../utils";
import {ChartStrategy} from "../strategy/strategy";
import {color10, color20} from "../colors";
export class Base extends EventEmitter {
  chart: Chart;
  columnsMap: {[k: string]: Column} = {};
  fieldsValues: {[k: string]: any[]} = {}
  dimensionValues: {[k: string]: any[]} = {}
  colors10 = color10;
  colors20 = color20;
  dataSet: DataSet = new DataSet();
  partition: PartitionData;
  strategy: ChartStrategy;

  constructor(
    public container: HTMLElement,
    public dataSource: DataSource,
    protected config: { [k: string]: any } = {},
  ) {
    super();
    this.init();
  }

  init() {
    this.chart = new Chart({
      container: this.container,
      autoFit: true,
      appendPadding: [20, 20, 20, this.config.slider?.y?.show ? 30 : 10],
      theme: {
        colors10: this.colors10,
        colors20: this.colors20
      },
      ...this.config
    });
    this.chart.on('touchstart', (ev) => {
      console.log(ev)
    })
  }

  initColumn() {
    const a = [];
    const d = [];
    const map = {}
    this.dataSource.columns.forEach(i => {
      if (i.type === 'Axis') {
        a.push(i);
      } else {
        d.push(i);
      }
      map[i.name] = i;
    })
    this.columnsMap = map;
    this.updateColumnValues();
  }

  updateColumnValues() {
    this.fieldsValues = getFieldsValues(this.dataSource);
    const {xColumns, yColumns, dimensions} = this.strategy;
    this.dimensionValues = this.strategy.dimensions.reduce((res, col) => {
      res[col.name] = this.fieldsValues[col.name]
      return res
    }, {});
    const dv = this.dataSet.createView().source(this.dataSource.data);
    dv.transform({
      type: 'partition',
      groupBy: dimensions.filter(i => !xColumns.includes(i) && !yColumns.includes(i)).map(i => i.name)
    })
    // @ts-ignore;
    this.partition = dv.rows;
  }

  draw(isUpdate?: boolean) {
    this.chart.render(isUpdate);
  }

  destroy() {
    this.chart.destroy();
  }
}
