import {DataSource, FieldPropMap, FunnelConfig, StairConfig} from '../interface';
import {RectBase} from './RectBase';
import Geometry from '@antv/g2/lib/geometry/base';
import {MarkerCfg, TooltipOption} from '@antv/g2/lib/interface';
import {CustomLegend} from "./customLegend";
import {createFieldPropMap, rectToolTip} from "../utils";
import {ChartStrategy} from "../strategy/strategy";
import {View} from "@antv/g2";
import {FunnelStrategy} from "../strategy/funnelStrategy";
import {color20, color10} from '../colors'
import {isEqual} from 'lodash'
import {formatNumber} from "../../../utils/unit";

export class Stair extends RectBase {
  type = 'stair'
  strategy: ChartStrategy;
  customLegend: CustomLegend;
  fieldPropsMap: FieldPropMap;
  channelOpt: { [channel: string]: any } = {
    color: {
      // values: this.colors10
    },
    shape: {
      values: ['rect', "light-rect"]
    }
  };
  totalRateMap = new Map<Record<string, any>, number>();
  rateMap = new Map<Record<string, any>, number>();

  toolTipOpt: TooltipOption = {
    showMarkers: false,
    shared: false,
    customContent: (title, data) => {
      return rectToolTip(title, data, this)
    }
  }

  private dataList: Record<string, any>[] = []

  constructor(
    public container: HTMLElement,
    public dataSource: DataSource,
    protected config: StairConfig = {},
    customStrategy?: ChartStrategy
  ) {
    super(
      container, dataSource,
      {
        ...config,
        appendPadding: config.showStepRate ? [20, 10, 80] : [20, 10]
      },
      customStrategy || {shape: ['rect', 'light-rect']},
      // customStrategy || new FunnelStrategy(dataSource, {shape: ['rect', "light-rect"], color: []}, {color10, color20})
    );
    this.fieldPropsMap = createFieldPropMap(this.dimensionValues, this.channelFields, this.channelOpt, this.chart);
    this.customLegend = new CustomLegend(this, this.lineMarkerFn);
    this.dataList = [...this.dataSource.data]
    if (config.forceSort) {
      const y = this.strategy.yColumns[0].name
      this.dataList.sort((a, b) => b[y] - a[y]);
      Object.keys(this.partition).forEach(k => {
        this.partition[k].sort((a, b) => b[y] - a[y]);
      })
    }
    if (this.config.showStepRate) {
      this.config.tooltipExtraDomStr = this.createTooltipExtraDomStr(this.config.tooltipExtraDomStr);
      this.calcRate();
    }
  }

  private createTooltipExtraDomStr(fn?: (name, value, data, rate) => string) {
    return (name, value, data) => {
      const rate = this.rateMap.get(data);
      const extraStr = fn && fn(name, value, data, rate) || '';
      return rate >= 0 ? `<div style="display: flex;justify-content: space-between;"><span>单步转化:</span><span>${formatNumber(rate * 100)}%</span></div> ${extraStr}` : extraStr;
    }
  }

  private calcRate() {
    if (this.strategy.dimensions.length > 1) {
      const y = this.strategy.yColumns[0].name;
      Object.keys(this.partition).forEach(k => {
        this.calculateDataItemRate(this.partition[k])
      })
    } else {
      this.calculateDataItemRate(this.dataList);
    }
  }
  private calculateDataItemRate(list: Record<string, any>[]) {
    const y = this.strategy.yColumns[0].name;
    for (let i = 1; i < list.length; i++) {
      const item = list[i];
      const data = this.dataList.find(i => isEqual(i, item))
      this.rateMap.set(data || item, list[i - 1][y] ? item[y] / list[i - 1][y] : 0)
      if (i === list.length - 1) {
        this.totalRateMap.set(data || item,  list[0][y] ? item[y] / list[0][y] : 0)
      }
    }
  }

  lineMarkerFn = (fieldsValue: { [k: string]: any }, index: number): MarkerCfg => {
    const color = this.getStyle('color', fieldsValue, index);
    const shape = this.getStyle('shape', fieldsValue, index);
    return {
      symbol: 'square',
      style: {
        fill: color,
        stroke: color,
        fillOpacity: shape === 'light-rect' ? .4 : 1,
        lineWidth: 1,
        lineDash: shape === 'light-rect' ? [1, 1] : [],
      }
    }
  }

  private renderTotalRate(view: View) {
    let data = this.dataList[this.dataList.length - 1];
    if (view.parent) {
      // @ts-ignore
      const list = this.partition['_' + Object.values(view.viewFieldsValue || {}).join('-')]
      data = this.dataList.find(i => isEqual(list[list.length - 1], i)) || data;
    }
    const content = '总体转化率：' + formatNumber(this.totalRateMap.get(data) * 100) + '%';
    (view || this.chart).annotation().text({
      position: ['50%', '100%'],
      offsetY: 24,
      content: content,
      style: {
        textAlign: 'center'
      }
    })
  }

  protected renderView(view: View, position?: string) {
    const defaultPos = `${this.positions[0].x}*${this.positions[0].y}`
    position = position || defaultPos;
    // @ts-ignore
    const notStack = [...this.strategy.xColumns, ...this.strategy.yColumns].some(i => i.name in (view.viewFieldsValue || {}));
    const geometry = view.interval() as Geometry;
    geometry.position(position);
    if (this.config.showStepRate) {
      this.renderTotalRate(view);
    }
    const dims = this.strategy.dimensions.filter(i => !this.strategy.xColumns.includes(i))
    if (dims.length) {
      geometry.adjust({
        type: 'dodge',
        dodgeBy: dims[0].name,
        marginRatio: 0
      })
    }
    return [geometry]
  }

  facet(dimension: string[]) {
    super.facet(dimension, {isTranspose: true})
  }

  draw() {
    super.draw();
    this.customLegend.drawLegend();
    if (this.config.facet) {
      this.facet(this.config.facetDimension)
    }
  }

  protected renderComponents(view?: View) {
    const chart = view || this.chart;
    chart.coordinate('rect').transpose().scale(1, -1);
    this.axis(view);
    this.scale(view);
    this.chart.tooltip(this.toolTipOpt);
    const y = this.strategy.yColumns[0].name
    this.chart.data(this.dataList);
  }

  protected renderChannel(geometries: Geometry[]) {
    super.renderChannel(geometries)
    geometries.forEach(geo => {
      geo.label({
          fields: [this.strategy.xColumns[0].name, this.strategy.yColumns[0].name],
          callback: (x, y) => {
            const data = this.dataList.find(item => item[this.strategy.xColumns[0].name] === x
              && item[this.strategy.yColumns[0].name] === y);
            const rate = this.config.showStepRate ? this.rateMap.get(data) : -1;
            const val = this.strategy.yColumns[0].labelFormat ? this.strategy.yColumns[0].labelFormat(y) : y;
            return {
              position: 'right',
              content: val + (rate >= 0 ? '\n' + formatNumber(rate * 100) + '%' : ''),
            }
          }
        });
    })
  }

  destroy() {
    this.customLegend.destroy();
    super.destroy();
  }
}
