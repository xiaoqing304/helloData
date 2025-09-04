import {Chart} from '@antv/g2';
import EventEmitter from 'events';
import {Column, DataSource, PartitionData} from '../interface';
import DataSet from '@antv/data-set';
import {getFieldsValues} from '../utils';
import {ChartStrategy} from '../strategy/strategy';
import {color10, color20} from '../colors';
import {createStrategy} from '../strategy';

export class NoneChart extends EventEmitter {
  chart: Chart;
  columnsMap: { [k: string]: Column } = {};
  fieldsValues: { [k: string]: any[] } = {};
  dimensionValues: { [k: string]: any[] } = {};
  colors10 = color10;
  colors20 = color20;
  dataSet: DataSet = new DataSet();
  partition: PartitionData;
  strategy: ChartStrategy;

  constructor(
    public container: HTMLElement,
    public dataSource: DataSource,
    protected config: { [k: string]: any } = {},
    public type: string
  ) {
    super();
    this.init();
  }

  init() {
    this.chart = new Chart({
      container: this.container,
      autoFit: true,
      appendPadding: [20, 10],
      theme: {
        colors10: this.colors10,
        colors20: this.colors20
      },
      ...this.config
    });
  }

  draw() {}

  destroy() {
    this.chart.destroy();
  }
}
