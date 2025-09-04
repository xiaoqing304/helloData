import {Data} from '@antv/g2/lib/interface';
import {Line} from "./component/Line";
import {Bar} from "./component/Bar";
import {Pie} from "./component/Pie";
import {Funnel} from "./component/Funnel";
import {Stair} from "./component/Stair";
import {Map} from './component/Map'
import {Path} from "./component/Path";
import {Box} from "./component/Box";
import {ChartStyle, SliderConfig} from "../../../interface/base";
import {NoneChart} from "./component/NoneChart";

export type ChartType = 'line' | 'bar' | 'area' | 'pie' | 'funnel' | 'stair' | 'map' | 'path' | 'box';

export type DataType = 'Linear' | 'Category' | 'Date';

export type FormatPosition = 'tooltip' | 'chart' | 'table' | 'file' | 'origin';

export interface Column {
  name: string;
  alias?: string;
  type: 'Dimension' | 'Axis';
  dataType: DataType;
  axis?: 'x' | 'y';
  labelFormat?: (value: any, location?: FormatPosition, dataItem?: Record<string, any>) => string;
  channel?: string;
  stack?: boolean;
  state?: any;
  isNumberType?: boolean
  isGroupBy?: boolean
}

interface timeItem {
  time:number;
  desc:string
}

export interface DataSource {
  data: Data;
  columns: Column[];
  columnValues: {[k: string]: any[]};
  timeWindow: number;
  resolution: number;
  [k: string]: any;
  start?:timeItem;
  end?:timeItem,
  timezone?:string,
}

export interface PathDataSource extends DataSource {
  data: PathNode[];
  links: PathLink[];
}

export interface PartitionData {
  [k: string]: Record<string, any>[]
}

export enum LegendCustomEvent {
  Reverse = 'Reverse',
  All = 'All'
}

export const CUSTOM_EVENT_KEY = 'TT_CUSTOM_EVENT_KEY'


export interface FieldPropMap {
  [channel: string]: {
    field: string,
    propMap: {[value: string]: string}
  }
}


export interface ChartConfig {
  // todo
  scrollLegend?: boolean;
  [k: string]: any
}

export interface RectConfig extends ChartConfig {
  facet?: boolean;
  facetDimension?: string[]
  titleFormatter?: (title, column, dataArr) => string;
  customPropStrategyCfg?: PropStrategyCfg[];
  tooltipExtraDomStr?: (name: string, value: number, data: Record<string, any>) => string;
  customToolTip?: (title: string, data: any[], chart) => string;
  xAxisTimeBase?: 'start' | 'end';
  slider?: SliderConfig
  chartStyle?: ChartStyle
}

export interface BoxConfig extends ChartConfig {
  titleFormatter?: (title, column, dataArr) => string;
  customPropStrategyCfg?: PropStrategyCfg[];
  customToolTip?: (title: string, data: any[], chart) => string;
  percentileNames?: string[];
  drawLineIndex?: number[];
}

export interface LineConfig extends RectConfig {
  showArea?: boolean
}
export interface PathConfig extends ChartConfig {
  tooltipExtraDomStr?: (el: any, elements: any[]) => string;
  depthNameFormat?: (depth: number) => string;
  showDepthName?: boolean;
}
export interface BarConfig extends RectConfig {

}

export interface FunnelConfig extends RectConfig {
  forceSort?: boolean;
  mode?: 'funnel' | 'horizontal-bar';
}

export interface StairConfig extends RectConfig {
  forceSort?: boolean;
  showStepRate?: boolean;
}

export interface MapConfig extends RectConfig {
  mapJSON: any;
}

export interface PathConfig extends ChartConfig {
  // todo
}

export type ChartComponent = Line | Bar | Pie | Funnel | Stair | Map | Path | Box | NoneChart;

export interface ChartParams {
  line: LineConfig;
  bar: BarConfig;
  area: LineConfig;
  pie: ChartConfig;
  stair: StairConfig;
  map: MapConfig;
  path: PathConfig;
  box: ChartConfig;
}

export interface TtChartCfg {
  type: ChartType;
  container: HTMLElement,
  dataSource: DataSource,
  [k: string]: any
}

export interface ItemProps {
  style?: {[k: string]: any}
  shape?: string;
  color?: string;
  size?: number;
}


export interface ChannelStrategy {
  shape?: (data: Record<string, any>, yAxisField) => string;
  color?: (data: Record<string, any>, yAxisField) => string;
  style?: (data: Record<string, any>, yAxisField) => {[k: string]: any};
  size?: (data: Record<string, any>, yAxisField) => number;
}

// 通道候选值
export interface PropsValuesCfg {
  shape?: string[],
  color?: string[],
}

export interface PropStrategyCfg {
  condition: {
    [k: string]: any
  }
  props: ItemProps
}

export interface ChannelFields {
  shape?: string[];
  color?: string[];
  style?: string[];
  size?: string[];
}

export interface FieldValuePropMap {
  [key: string]: ItemProps
}

export interface PathData {
  nodes: PathNode[];
  links: PathLink[];
}

export interface PathNode {
  name: string;
  value?: number;
  depth?: number;
  targetLinks?: PathLink[]
  sourceLinks?: PathLink[]
  type?: 'node';
  [k: string]: any;
}
export interface PathLink {
  source: string;
  target: string;
  value: number
  type?: 'link';
  [k: string]: any;
}
