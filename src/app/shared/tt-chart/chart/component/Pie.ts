import {Base} from "./base";
import {ChartConfig, Column, DataSource, FieldPropMap} from "../interface";
import {createFieldPropMap, getPropFromMap, pieToolTip, rectToolTip} from "../utils";
import {CustomLegend} from "./customLegend";
import {ScaleOption, TextOption} from "@antv/g2/lib/interface";
import {formatNumber} from "../../../utils/unit";
import {View} from "@antv/g2";
import {ChartStrategy} from "../strategy/strategy";
import {createStrategy} from "../strategy";
import {FunnelStrategy} from "../strategy/funnelStrategy";


export class Pie extends Base {
  readonly type = 'pie';
  scaleColumn: Column;
  stackColumn: Column;
  channelFields: {[channel: string]: string[]} = {};
  faceted: boolean;
  fieldPropsMap: FieldPropMap;
  customLegend: CustomLegend;
  scaleOpt: { [k: string]: ScaleOption } = {};
  channelOpt: {[channel: string]: any} = {
    color: {},
    shape: {
      values: ['rect', 'light-rect']
    }
  };
  channels: string[] = ['shape', 'color'];
  total: {[k: string]: number} = {};
  strategy: ChartStrategy

  constructor(
    public container: HTMLElement,
    public dataSource: DataSource,
    protected config: ChartConfig = {},
    strategyCfg?: ChartStrategy
  ) {
    super(container, dataSource, {...config, appendPadding: [0]});
    if (dataSource.columns.filter(i => i.axis === 'y').length > 1) {
      this.dataSource = this.changeDataSource(dataSource)
    }
    this.strategy = strategyCfg || new FunnelStrategy(
      this.dataSource,
      {color: this.colors10, shape: ['rect', 'light-rect']},
      {color10: this.colors10, color20: this.colors20},
      config.customPropStrategyCfg
    )
    this.initColumn();
    this.initPie();
    this.fieldPropsMap = createFieldPropMap(this.dimensionValues, this.channelFields, this.channelOpt, this.chart);
    // @ts-ignore
    this.customLegend = new CustomLegend(this, this.lineMarkerFn, this.type);
    this.chart.interaction('element-active');
    // this.chart.interaction('element-highlight');
    this.total = Object.keys(this.partition).reduce((res, k) => {
      res[k] = this.partition[k].reduce((pre, item) => item[this.strategy.yColumns[0].name] + pre, 0)
      return res;
    }, {})
  }

  lineMarkerFn = (fieldsValue) => {
    const color = this.strategy.channelStrategy.color?.(fieldsValue, null) || this.colors10[0];
    const shape = this.strategy?.channelStrategy.shape?.(fieldsValue, null) || 'rect';
    return {
      symbol: 'circle',
      style: {
        fill:  color,
        stroke: color,
        fillOpacity: shape === 'light-rect' ? .4 : 1,
        lineWidth: 1
      }
    }
  }

  initPie() {
    this.initChannel();
    this.stackColumn = this.strategy.xColumns[0];
    this.scaleColumn = this.strategy.yColumns[0];
    this.strategy.dimensions.forEach(i => {
      this.scaleOpt[i.name] = {
        type: 'cat',
        showLast: true
      };
    })
  }

  changeDataSource(dataSource: DataSource): DataSource {
    const originCol = dataSource.columns.find(i => i.name === String(dataSource.columnValues.timeCompare[0]));
    const percentCol = dataSource.columns.find(i => i.name === String(dataSource.columnValues.timeCompare[1]));
    const y: Column = { name: 'yAxis', type: 'Dimension', dataType: 'Category', channel: 'shape', labelFormat: (v) => +v ? percentCol.alias : originCol.alias}
    const value: Column = { ...originCol, name: 'value'}
    const data = dataSource.data.reduce<Record<string, any>[]>((res, item) => {
      [originCol.name, '_origin_' + percentCol.name].forEach(k => {
        res.push({...item, yAxis: k, value: item[k]})
      })
      return res
    }, [])
    return {
      ...dataSource,
      data,
      columns: dataSource.columns.filter(i =>
        i.name !== String(dataSource.columnValues.timeCompare[0]) &&
        i.name !== String(dataSource.columnValues.timeCompare[1])
      ).concat(y, value)
    }
  }

  initChannel() {
    let count = 0;
    this.strategy.dimensions.map(item => {
      const channel = item.channel && this.channels.includes(item.channel) ? item.channel : this.channels[count++ % this.channels.length];
      this.channelFields[channel] = this.channelFields[channel] || [];
      this.channelFields[channel].push(item.name);
    });
  }

  facet(dimensions: string[]) {
    this.chart.clear();
    this.faceted = true;
    const fields = dimensions?.length ? dimensions : this.strategy.dimensions.filter(i => !i.axis).map(i => i.name);
    // @ts-ignore
    this.chart.facet('tt-facet', {
      fields,
      fieldsValues: this.fieldsValues,
      columnData: this.dataSource.columns,
      viewMinHeight: 200,
      wrapEl: this.container,
      cols: 2,
      padding: 20,
      eachView: (view, obj) => {
        this.renderView(view);
        this.drawPercent(view)
        this.drawTotal(view, obj.data)
      },
      title: {
        offsetY: 5,
        style: {
          fill: '#787878',
          fontWeight: 'bold',
        }
      }
    });

    setTimeout(() => this.chart.forceFit())
  }

  doubleYFacet(dimensions: string[]) {
    this.chart.clear();
    this.faceted = true;
    const fields = dimensions?.length ? dimensions : this.strategy.dimensions.filter(i => !i.axis).map(i => i.name);
    // @ts-ignore
    this.chart.facet('tt-2y-facet', {
      fields,
      fieldsValues: this.fieldsValues,
      columnData: this.dataSource.columns,
      viewMinHeight: 200,
      wrapEl: this.container,
      padding: 20,
      eachView: (view, obj) => {
        this.renderView(view, obj.yCol);
        this.drawPercent(view, obj.yCol);
        this.drawTotal(view, obj.data);
      },
    });
  }

  renderView(view, yCol?: Column) {
    const colName = yCol ? yCol.name : this.scaleColumn.name;
    const geometry = view.interval()
      .position(colName)
      .color(this.stackColumn.name)
      .label(colName, {
        content: (data) => {
          return `${this.stackColumn.labelFormat ? this.stackColumn.labelFormat(data[this.stackColumn.name], 'chart') : data[this.stackColumn.name]}`
        },
        style: {
          fill: '#868686'
        },
      })
      .adjust('stack');
    view.coordinate('theta', {
      radius: 0.85,
      innerRadius: 0.55,
    }).rotate(Math.PI / 2);
    view.scale(colName, {
      formatter: (val) => {
        this.scaleColumn.labelFormat
        return this.scaleColumn.labelFormat ? this.scaleColumn.labelFormat(val, 'chart') : val;
      },
    });
    view.legend({
      flipPage: !!this.config.scrollLegend,
      itemName: {
        formatter: (text) => {
          return this.stackColumn.labelFormat ? this.stackColumn.labelFormat(text, 'chart') : text;
        }
      }
    });
  }

  drawPercent(view: View, yCol?: Column) {
    const colName = yCol ? yCol.name : this.scaleColumn.name;
    view.interval()
      .position(colName)
      .color(this.stackColumn.name)
      .label(colName, {
        offset: -5,
        content: (data) => this.getPercent(data),
      })
      .adjust('stack')
      .style(() => {
        return {
          opacity: 0,
        }
      });
  }

  drawTotal(view: View, data: Record<string, any>[]) {
    const config: TextOption = {
      position: ['50%', '50%'],
      style: {
        fontSize: 14,
        fill: '#8c8c8c',
        fontWeight: 'bold',
        textAlign: 'center'
      },
    };
    view.annotation().text({
      ...config,
      content: formatNumber(this.getTotal(data[0]))
    })
  }

  draw(isUpdate?: boolean) {
    if (this.strategy.yColumns.length > 1) {
      this.doubleYFacet([]);
      // this.customLegend.hideLegend();
    } else if (Object.keys(this.partition).length > 1) {
      this.facet([]);
      // this.customLegend.hideLegend();
    } else {
      this.renderView(this.chart);
      this.drawPercent(this.chart)
      this.drawTotal(this.chart, this.dataSource.data);
    }
      this.customLegend.drawLegend();
    this.chart.tooltip({
      showMarkers: false,
      customContent: (title, data) => {
        return pieToolTip(title, data, this)
      }
    });
    this.chart.scale(this.scaleOpt);
    this.chart.data(this.dataSource.data);
    super.draw(isUpdate);
  }


  getTotal(dataRecord: Record<string, any>) {
    const p = this.strategy.dimensions.filter(i => i.name !== this.stackColumn.name && !i.stack && !(i.axis && !i.channel)).map(i => dataRecord[i.name]).join('-');
    return Object.keys(this.total).length === 1 ? Object.values(this.total)[0] : this.total['_' + p];
  }

  getPercent(data: Record<string, any>) {
    const value = data[this.strategy.yColumns[0].name];
    const total = this.getTotal(data);
    const percent = value / total * 100;
    return `${value}次\n${formatNumber(percent)}%`
  }

  destroy() {
    super.destroy();
    this.customLegend?.destroy()
  }
}
