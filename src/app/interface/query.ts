import {ChartState, Filter, FilterGroup, Func, TableField, TimeDescription, TimeField, ViewStyle} from "./base";
import {TimeOverride} from "./cohort";

export type TableFieldParam = {
  identifier: TableField["id"];
  type: TableField["field_type"];
  alias: TableField['alias']
} & {  [k in keyof TableField]?: TableField[k]; };

export interface AggregatorParam {
  func?: Func;
  aggregator_title?: string;
  dim?: TableFieldParam;
  activity_granularity?: string;
  percent_num?: number;
}

export interface DistributionParam {
  actor_key_value?: string;
  max?: number;
  min?: number;
  auto_max?: number;
  auto_min?: number;
  step?: number;
  distribution_by: AggregatorParam;
  step_interval?: string[];
  step_count?: number;
}

export interface FunnelParam {
  funnel_id?: number;
  detail?: any
}

export interface DrillState {
  start: TimeField;
  end: TimeField;
  cache: boolean;
  sample: boolean;
  trySpark?: boolean;
  tryClickhouse?: boolean;
  group_by: TableFieldParam[];
  aggregators?: AggregatorParam[];
  time_window?: string | number;
  granularity?: string | number;
  time_compare?: TimeField; // 其中time代表范围毫秒数 start-end;
  filter_group?: FilterGroup[];
  basic_group?: FilterGroup;
  filter_type?: 'basic' | 'compare';
  distribute_param?: DistributionParam;
  funnel_param?: FunnelParam;
  [k: string]: any;
}

export interface ChartQuery {
  view: ViewStyle;
  realView?: ViewStyle;
  table: number;
  drill_state: DrillState;
  dashboard_filter?: boolean; // dashboard发起的查询中是否包含全局过滤条件
  source_page?: string;
  share_detail?: string;
  dimValueMap?: {[fieldAlias: string]: {[k: string]: string}}
  [k: string]: any;
}

export interface EventAnalysisQueryFormData extends ChartQuery {
  EAP: EventAnalysisParam;
  projectId: number;
}


export type ChartQueryParamInfo = {
  client_qid: string; // getUuid()生成
  source_page: string; // 查询发起的页面
} & ChartQuery;


export interface EventAnalysisField {
  field: TableField;
  type: 'event' | 'dimension' | 'crowd'
  func?: EventAnalysisFieldFunc
  filter?: Filter
}

export enum EventAnalysisFieldFunc {
  次 = 'count',
  人 = 'user',
  人均 = 'average',
}

export const EventAnalysisFieldFuncName: {[k in EventAnalysisFieldFunc]: string} = {
  [EventAnalysisFieldFunc.次]: '次数',
  [EventAnalysisFieldFunc.人]: '人数',
  [EventAnalysisFieldFunc.人均]: '人均',
}

export interface CustomParam {
  showResolution?: boolean;
  showTimeCompare?: boolean;
  hideOthers?: boolean;
  cumulative?: boolean;
  timeCompare?: TimeDescription;
  topN?: number;
}

export interface EventAnalysisParam {
  labels: string[]
  events: EventAnalysisField[],
  dimension: EventAnalysisField[],
  crowds: EventAnalysisField[],
  time: TimeOverride;
  resolution: number;
  filters: FilterGroup,
  custom?: CustomParam;
  view: string;
  state?: ChartState | null;
  source?: 'event' | 'funnel' | 'retain' | 'distribution' | 'samples' | 'path' | 'interval';
  timezone?:string;
}

export interface FunnelAnalysisParam extends EventAnalysisParam {
  steps: Filter[];
  dimensionValues: (string | number)[];
  funnelTime: {
    time: number;
    desc: (string | number)[]
  };
  compareType: 'dim' | 'crowd';
  view: ViewStyle.funnel | ViewStyle.funnel_trend
  source: 'funnel'
}

export interface RetainAnalysisParam extends EventAnalysisParam {
  // steps: Filter[];
  retainValue: 'day',
  events: [];
  startEvent: Filter[];
  endEvent: Filter[];
  dimensionValues: (string | number)[];
  retainTime: {
    time: number;
    desc: (string | number)[]
  };
  compareEvent: Filter[],
  compareType: 'dim' | 'crowd' | 'behavior';
  view: ViewStyle.retention_matrix | ViewStyle.retention_tendency
  source: 'retain',
  end_action_time_window: string,
  end_action_offset: number,
}
export interface DistributionAnalysisParam extends EventAnalysisParam {
  dimensionValues: (string | number)[];
  compareType: 'dim' | 'crowd';
  view: ViewStyle.distribution | ViewStyle.box | ViewStyle.time
  source: 'distribution'
  groupBy: Filter;
  aggregator: AggregatorParam;
  stepSection: StepSection;
  stepSize?: number;
  stepMin?: number;
  stepMax?: number;
  max?: number;
  min?: number;
  low?: number;
  high?: number;
  middle?: number;
  avg?: boolean;
  percentNum?: number;
  showRate?: boolean;
}

export interface DetailQueryParam extends EventAnalysisParam {
  dimensionValues: (string | number)[];
  funnelTime: {
    time: number;
    desc: (string | number)[]
  };
  compareType: 'dim' | 'crowd';
  view: ViewStyle.samples
  source: 'samples'
  table:number
  samples:TableFieldParam[]
  global_limit:number
  user_limit:number
  sort_by:TableField
  sort_direction:string
}

export type StepSection = number | string[];


export interface PathAnalysisParam extends EventAnalysisParam {
  direct:string;
  group_by:TableFieldParam[]
  forward: number;
  backward: number;
  top: number;
  limit: number;
  mergeSame: boolean;
  timeWindow: number;
  view: ViewStyle.path
  source: 'path'
}

export interface IntervalAnalysisParam extends DistributionAnalysisParam {
  startEvent: Filter[];
  endEvent: Filter[];
} 
