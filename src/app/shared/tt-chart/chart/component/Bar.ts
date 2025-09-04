import {BarConfig, DataSource, FieldPropMap, LineConfig} from '../interface';
import {RectBase} from './RectBase';
import Geometry from '@antv/g2/lib/geometry/base';
import {AdjustOption, MarkerCfg, TooltipOption} from '@antv/g2/lib/interface';
import {CustomLegend} from "./customLegend";
import {createFieldPropMap, dateMoment, getPropFromMap, rectToolTip} from "../utils";
import {ChartStrategy} from "../strategy/strategy";
import {View} from "@antv/g2";


export class Bar extends RectBase {
  type = 'bar'
  strategy: ChartStrategy;
  customLegend: CustomLegend;
  fieldPropsMap: FieldPropMap;
  adjustOpt: AdjustOption[] = []
  channelOpt: {[channel: string]: any} = {
    color: {
      // values: this.colors10
    },
    shape: {
      values: ['rect', 'light-rect']
    }
  };

  toolTipOpt: TooltipOption = {
    // showMarkers: false,
    shared: true,
    customContent: (title, data) => {
      return rectToolTip(title, data, this)
    }
  }

  constructor(
    public container: HTMLElement,
    public dataSource: DataSource,
    protected config: BarConfig = {},
    customStrategy?: ChartStrategy
  ) {
    super(container, dataSource, config, customStrategy || {shape: ['rect', 'light-rect']});
    this.fieldPropsMap = createFieldPropMap(this.dimensionValues, this.channelFields, this.channelOpt, this.chart);
    this.customLegend = new CustomLegend(this, this.lineMarkerFn)
    this.initAdjust();
  }

  lineMarkerFn = (fieldsValue: {[k: string]: any}, index: number): MarkerCfg => {
    const color = this.getStyle('color', fieldsValue, index);
    const shape = this.getStyle('shape', fieldsValue, index);
    return {
      symbol: 'square',
      style: {
        fill:  color,
        stroke: color,
        fillOpacity: shape === 'light-rect' ? .4 : 1,
        lineWidth: 1,
        lineDash: shape === 'light-rect' ? [1, 1] : [],
      }
    }
  }
  initAdjust() {
    this.adjustOpt = this.strategy.dimensions.map(i => {
      if (!i.stack) {
        return {
          type: 'dodge',
          dodgeBy: i.name,
          marginRatio: 0
        }
      } else {
        return {
          type: 'stack'
        }
      }
    });
    this.adjustOpt.sort((a, b) => a.type === 'dodge' ? -1 : 1);
  }

  protected renderView(view: View, position?: string) {
    const defaultPos = `${this.positions[0].x}*${this.positions[0].y}`
    position = position || defaultPos;
    // @ts-ignore
    const notStack = [...this.strategy.xColumns, ...this.strategy.yColumns].some(i => i.name in (view.viewFieldsValue || {}));
    const geometry = position === defaultPos ?
      view.interval().adjust(this.adjustOpt.filter(i => notStack ? i.type !== 'stack' : true))
      : view.line() as Geometry;
    geometry.position(position);
    if (position === defaultPos) {
      view.interaction('active-region')
    }
    return [geometry]
  }

  facet(dimensions?: string[]) {
    this.chart.removeInteraction('active-region');
    super.facet(dimensions);
  }

  draw() {
    super.draw();
    this.customLegend.drawLegend();
    if (this.config.facet) {
      this.facet(this.config.facetDimension)
    }
  }

  destroy() {
    this.customLegend.destroy();
    super.destroy();
  }
}
