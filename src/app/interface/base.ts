export interface ValidErrors {
  [key: string]: boolean
}

export interface Filter {
  dim?: TableField;
  operator: FilterOperator;
  type: FilterType | FilterTypeStr;
  values?: any[];
  child_filters?: Filter[];
}

export interface FilterGroup {
  name: string | any;
  filter: Filter;
  disClear?: boolean; // 禁用清空没有筛选条件的组
  [key: string]: any;
}


export enum Func {
  Count = 'count',
  Unique = 'count_distinct',
  Activity = 'activity',
  Sum = 'sum',
  Average = 'avg',
  Maximum = 'max',
  Minimum = 'min',
  Percentile = 'percentile'
}

export enum FilterType {
  Logical = 'logical',
  Compare = 'compare',
  Predefine = 'predefine'
}

export type FilterTypeStr = 'logical' | 'compare' | 'predefine';

export type FilterOperator = 'eq' | 'in' | 'gt' | 'lt' | 'gteq' | 'lteq' // compare
  | 'ne' | 'not_in' | 'start_with' | 'end_with' | 'contains'
  | 'set_contains' | 'set_excludes' | 'in_cohort'
  | 'not_in_cohort' | 'in_crowd' | 'not_in_crowd'
  | 'or' | 'and' // logical

export interface Dataset {
  /** 表的字段数量 */
  columns: number;
  /** Hive表完全限定名称 */
  name: string;
  /** 表的展示名称 */
  alias: string;
  /** 表的ID */
  id: number;
  /** 表的类型，目前仅支持hive */
  type: string;
  /** 表信息 */
  ext_info: string;
  start_time: number;
  in_clickhouse?: boolean;
}

export enum FieldCategory {
  PublicEvent = 1,
  PublicColumn = 2,
  EventVar = 3,
  UserAttr = 4,
  ActorMetric = 5,
  DiyIden = 6,
  CompositeMetric = 9,
  PredefineFilter = 10,
  DerivedColumn = 14,
  CircleEvent = 15,
  TrackEvent = 16,
  CombineEvent = 17,
  // EVENT_COLUMN("事件字段", "event_column", true, 1),
  // PUBLIC_COLUMN("公共字段", "public_column", true, 2),
  // EXTEND_COLUMN("业务参数", "extend_column", true,3),
  // LOOKUP_COLUMN("用户属性", "lookup_column", true, 4),
  // PER_ACTOR_METRIC("个体指标", "per_actor_metric", false, 5),
  // CUSTOM_OR_RATIO_METRIC("自定义指标", "custom_or_ratio_metric", false, 6),
  // FUNNEL_METRIC("漏斗指标", "funnel_metric", false, 7),
  // COMPOSITE_METRIC("复合指标", "composite_metric", false, 9),
  // PREDEFINE_FILTER("常用筛选", "predefine_filter", false, 10),
  // RESERVED1("自定义标签", "reserved", true,11),
  // DERIVED_COLUMN("衍生字段",  "derived_column", true, 14),
  // CIRCLE_EVENT("圈选事件", "circle", false, 15),
  // CODE_EVENT("埋点事件", "custom", false, 16),
  // UNION_EVENT("合并事件", "union_event", false, 17),
  // UNKNOWN("未知标签", "unknown", false,0);
}

export interface TableField {
  /** 字段的显示名称，在数据源内全局唯一 */
  alias: string;
  source_name?: string;
  /** 字段的ID */
  id?: number;
  identifier?: number;
  /** 字段的类型，字段类型+字段ID的组合全局唯一 */
  field_type?: string;
  /** 字段值类型，如string，int */
  data_type?: string;
  /** actor列 */
  actor_key?: boolean;
  /** 时间列 */
  time_key?: boolean;
  /** name列 */
  name?: string;
  /** description列 */
  description?: string;
  /** column或者func */
  type: string;
  /** 用于实时请求候选值 */
  values_type?: 'column_name' | 'column_id';
  deleted?: boolean;
  aggregable?: boolean;
  groupable?: boolean;
  official?: boolean;
  category_type?: number | FieldCategory;
  category_order?: number;
  table_id?: number;
  actor_id?: number;

  owner?: string;
  isOwner?: boolean;
  [k: string]: any
}

export interface TableFieldCandidate {
  /** 字段的ID */
  id: number;
  /** 字段候选值列表 */
  values: any[];
  /** 候选值说明列表 */
  descriptions?: string[];
}


export interface Table {
  id: number;
  type: string;
  alias: string
}


export interface TimeDescription {
  time: number;
  desc: string
}

export interface IconButtonsCfg {
  icon: string;
  title: string;
  confirm?: string;
  handler: Function;
}

export enum ViewStyle {
  time = "time_line",
  table = "table",
  number = "number",
  distribution = "distribution",
  pie = "pie",
  bar = "bar",
  stair = "stair",
  samples = "samples",
  path = "path",
  retention_matrix = "retention_matrix",
  retention_tendency = "retention_tendency",
  funnel = "funnel",
  funnel_trend = "funnel_trend",
  geo = "geo",
  geo_trend = "geo_trend",
  box = "box"
}

export const ViewShortName = {
  [ViewStyle.time]: 'tl',
  [ViewStyle.table]: 'ta',
  [ViewStyle.number]: 'nu',
  [ViewStyle.distribution]: 'di',
  [ViewStyle.pie]: 'pi',
  [ViewStyle.bar]: 'ba',
  [ViewStyle.samples]: 'sa',
  [ViewStyle.path]: 'pa',
  [ViewStyle.retention_matrix]: 'rm',
  [ViewStyle.retention_tendency]: 'rt',
  [ViewStyle.funnel]: 'fu',
  [ViewStyle.funnel_trend]: 'ft',
  [ViewStyle.geo]: 'ge',
  [ViewStyle.geo_trend]: 'gt',
  [ViewStyle.box]: 'bo',
}

export interface TimeField {
  desc: string;
  time: number;
  timezone?:string;
  originalDesc?: string;
}

export enum FilterMode {
  Default,
  Metric,
  Dashboard,
  Cohort,
  Funnel,
  Samples,
  Path,
  NotLookUp,
  CustomFilter,
  Crowd,
  Retention,
  OnlyEvent,
  CombineFilter,
  General,
  Retain,
}

export enum timeEnum {
  second = "Second",
  minute = "Minute",
  hour = "Hour",
  day = "Day",
  week = "Week",
  month = "Month",
  year = "Year"
}

export enum MetricType {
  PerActor = 'per_actor_metric',
  Custom = 'custom_metric',
  Ratio = 'ratio_metric'
}

export interface UserInfo {
  "username": string; // 域账号
  "name": string; // 中文名
  "corp": string; // 公司
  "maintainer": boolean; // 管理员
  "ext_info": UserCustomSetting; // 用户默认配置
  "ldap_name": string; //拼音
}

export enum LocalType {
  ZH = 'zh',
  EN = 'en'
}

export interface UserCustomSetting {
  dashboard_id?: string;
  dashboard?: {
    [scheme: string]: string // dashboardID
  }
  curCorp?: string;
  lastTableId?: number;
  disClickhouse?: boolean;
  showChainRatio?: boolean;
  showLabel?:boolean;
  local?: LocalType;
  xAxisTimeBase?: 'start' | 'end';
  compareTimeOpts?: string[];
  [k: string]: any
}


export interface AgeisUser {
  momoid: number;
  name: string;
  email: string;
  permissions?: string[];
  photo?: string;
}


export type ValueOf<T> = T[keyof T];

export interface ChartState {
  face?: string[] | boolean;
  slice?: {
    field: string;
    value: string;
  }
  type?: string;
  filter?: ChartFilter[];
  isFunnelRate?: boolean;
  slider?: SliderConfig;
  styles?: ChartStyle
  checked?: Record<any, any>[];
  collapsed?: Record<any, any>[]
  isRetainTrend?: boolean
}

export interface SliderItemConfig {
  show: boolean;
  start?: number;
  end?: number;
}

export interface SliderConfig {
  x?: SliderItemConfig;
  y?: SliderItemConfig;
}

export interface ChartStyle {
  yAxis?: {
    min?: number;
    max?: number;
  }
  retentionReverse?: boolean
}


export interface ChartFilter {
  field: string;
  values: (string | number)[]
}

export enum CategoryId {
  未知标签 = '0' ,
  事件字段 = '1',
  公共字段 = '2',
  业务参数 = '3',
  用户属性 = '4',
  个体指标 = '5',
  预定义指标 = '6',
  漏斗指标 = '7',
  计算指标Or复合指标 = '9',
  常用筛选 = '10',
  自定义标签 = '11',
  衍生字段 = '14',
  圈选事件 = '15',
  埋点事件 = '16',
  合并事件 = '17'
}
