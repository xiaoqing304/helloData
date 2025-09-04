import {BoxConfig, ChartConfig, DataSource, FieldPropMap, LineConfig} from '../interface';
import {RectBase} from './RectBase';
import Geometry from '@antv/g2/lib/geometry/base';
import {MarkerCfg, TooltipOption} from '@antv/g2/lib/interface';
import * as moment from 'moment';
import {
  boxTooltip,
  cartesian,
  createFieldPropMap,
  dateMoment,
  getPropFromMap,
  recordValueGetter,
  rectToolTip
} from "../utils";
import {CustomLegend} from "./customLegend";
import {View} from "@antv/g2";
import {formatNumber} from "../../../utils/unit";
import {ChartStrategy} from "../strategy/strategy";
import {getLineShapeStyle} from "../register/shape";
import {createStrategy} from "../strategy";


const defaultPercentileNames: string[] = ['最小值', '下四分位', '中位数', '上四分位', '最大值', '平均值'];
const defaultDrawLineIndex: number[] = [5];

export class Box extends RectBase {
  readonly type = 'box';
  strategy: ChartStrategy;
  customLegend: CustomLegend;
  fieldPropsMap: FieldPropMap;
  channelOpt: {[channel: string]: any} = {
    color: {
      // values: this.colors10
    },
    shape: {
      values: ['box']
    }
  };
  get percentileNames(): string[] {
    return Array.isArray(this.config.percentileNames) ? this.config.percentileNames : [...defaultPercentileNames];
  }
  get drawLineIndex(): number[] {
    return Array.isArray(this.config.drawLineIndex) ? this.config.drawLineIndex : [...defaultDrawLineIndex];
  }

  toolTipOpt: TooltipOption = {
    showMarkers: false,
    shared: true,
    customContent: (title, data) => {
      return boxTooltip(title, data, this)
    }
  }


  constructor(
    public container: HTMLElement,
    public dataSource: DataSource,
    public config: BoxConfig = {},
    customStrategy?: ChartStrategy
  ) {
    super(container, dataSource, config, customStrategy || {shape: ['box']});
    this.fieldPropsMap = createFieldPropMap(this.dimensionValues, this.channelFields, this.channelOpt, this.chart);
    this.customLegend = new CustomLegend(this, this.lineMarkerFn);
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

  protected renderChannel(geometries: Geometry[]) {
    super.renderChannel(geometries);
    geometries.forEach(i => i.adjust('dodge').state({
      active: {
        style: (element) => ({})
      }
    }));
  }

  protected renderView(view: View, position?: string) {
    position = position || `${this.positions[0].x}*${this.positions[0].y}`;
    const geometries = [view.schema()] as Geometry[];
    geometries.forEach(geometry => {
      geometry.position(position);
      geometry.shape('box')
    })
    return geometries
  }

  initScale() {
    super.initScale();
    const yField = this.strategy.yColumns[0].name;
    this.scaleOpt[yField].values = this.dataSource.columnValues[yField];
  }

  draw() {
    const view = this.chart.createView();
    this.drawLineIndex.forEach(i => {
      this.drawRecordLine(i);
    });
    const geos = this.renderView(view);
    view.legend(false);
    const {x, y} = this.positions[0];
    view.data(this.dataSource.data.map(i => ({...i, [y]: i[y].slice(0, 5)})));
    this.renderChannel(geos);
    this.renderComponents(view);
    view.interaction('active-region');
    this.customLegend.drawLegend();
    if (this.config.facet) {
      this.facet(this.config.facetDimension)
    }
  }

  drawRecordLine(index: number) {
    const {x, y} = this.positions[0];
    const dataList = this.dataSource.data.map(item => ({...item, [y]: recordValueGetter(item, y + '.' + index), _pointIndex: index}));
    const view = this.chart.createView();
    const lineGeo = view.line().position(x + '*' + y).shape('smooth-dot');
    const pointGeo = view.point().position(x + '*' + y);//.shape('smooth-dash');
    this.renderChannel([lineGeo, pointGeo]);
    this.axis(view);
    view.legend(false);
    this.scaleOpt[y].sync = true;
    this.scaleOpt[x].sync = true;
    view.data(dataList);
  }

  destroy() {
    this.customLegend.destroy();
    super.destroy();
  }
}
