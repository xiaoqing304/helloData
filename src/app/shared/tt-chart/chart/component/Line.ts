import {ChartConfig, DataSource, FieldPropMap, LineConfig} from '../interface';
import {RectBase} from './RectBase';
import Geometry from '@antv/g2/lib/geometry/base';
import {MarkerCfg, TooltipOption} from '@antv/g2/lib/interface';
import * as moment from 'moment';
import {cartesian, createFieldPropMap, dateMoment, getPropFromMap, rectToolTip} from "../utils";
import {CustomLegend} from "./customLegend";
import {View} from "@antv/g2";
import {formatNumber} from "../../../utils/unit";
import {ChartStrategy} from "../strategy/strategy";
import {getLineShapeStyle} from "../register/shape";
import {createStrategy} from "../strategy";


export class Line extends RectBase {
  type = 'line';
  strategy: ChartStrategy;
  customLegend: CustomLegend;
  fieldPropsMap: FieldPropMap;
  channelOpt: {[channel: string]: any} = {
    color: {
      // values: this.colors10
    },
    shape: {
      values: ['smooth', 'smooth-dash', 'smooth-dot']
    }
  };

  toolTipOpt: TooltipOption = {
    showCrosshairs: true,
    shared: true,
    customContent: (title, data) => {
      return rectToolTip(title, data, this)
    }
  }

  constructor(
    public container: HTMLElement,
    public dataSource: DataSource,
    protected config: LineConfig = {},
    customStrategy?: ChartStrategy
  ) {
    
    super(container, dataSource, config, customStrategy || {shape: ['smooth', 'smooth-dash', 'smooth-dot']});
    this.fieldPropsMap = createFieldPropMap(this.dimensionValues, this.channelFields, this.channelOpt, this.chart);
    this.customLegend = new CustomLegend(this, this.lineMarkerFn)
  }

  lineMarkerFn = (fieldsValue: {[k: string]: any}, index: number): MarkerCfg => {
    const color = this.getStyle('color', fieldsValue, index);
    const shape = this.getStyle('shape', fieldsValue, index);

    return {
      symbol: 'hyphen',
      style: {
        fill:  color,
        stroke: color,
        ...getLineShapeStyle(shape)
      }
    }
  }

  protected renderView(view: View, position?: string) {
    position = position || `${this.positions[0].x}*${this.positions[0].y}`;
    const geometries = [view.line()] as Geometry[];
    if (this.config.showArea) {
      geometries.push(view.area())
    }
    geometries.forEach(geometry => {
      geometry.position(position);
      if (!this.strategy.channel.shape) {
        geometry.shape('smooth')
      }
    })
    return geometries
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
