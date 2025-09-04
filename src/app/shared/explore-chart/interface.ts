import {ChartType, DataSource} from "../tt-chart/chart/interface";
import {ChartControl} from "./chart-control";
import {ViewStyle} from "../../interface/base";

export type FunctionControlType = 'facet' | 'slice' | 'brush' | 'slider' | 'setting';

export type ControlType = FunctionControlType | ChartType | 'table';

export interface ChartControlCfg {
  type: ControlType | 'root';
  viewTypes?: Array<ChartControlCfg | ControlType>;
  visibleFn?: (dataSource: DataSource, view: ViewStyle) => boolean;
}

export type ChartTypeControlCfg = {
  [k in ViewStyle]?: Array<ChartControlCfg | ControlType>
}

export type TypeInfoMap = {[k in ControlType]?: {icon: string, tooltipTitle: string, cate: 'action' | 'chart'}}

export type ChartTypeControls = {
  [k in ViewStyle]?: ChartControl
}

