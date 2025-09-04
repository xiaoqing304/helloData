import { LabelItem } from "@antv/g2/lib/geometry/label/interface";
import {DashboardPermission} from "../shared/form-modal/modals/dashboard-form/type";
import {Filter, Func, TableField} from "./base";
import { TableInfo } from "./database";

export interface AutoTrackSnapshot {
  ios: AutoTrackDef;
  android: AutoTrackDef;
  h5: AutoTrackDef;
}

export interface AutoTrackDef {
  defKey: string;

  [k: string]: string;
}

export interface DeviceAutoTrackSnapshot {
  width: string;
  height: string;
  pageId: string;
  screenshot: string;
  objects: DeviceAutoTrackObject[];
  clientSource: ClientSource;
}

export interface DeviceAutoTrackObject {
  element_id: string;
  left: number;
  top: number;
  width: number;
  height: number;
  webUrl?: string; // todo 首期不实现
}

export enum ClientSource {
  Android = 'android',
  iOS = 'ios',
  H5 = 'h5',
}

export enum EventStatus {
  New = "newBuild",
  Online = "online",
  Offline = "offline"
}

export enum EventTestResult{
  True ='true',
  False = 'false'
}

export interface ITrackEvent {
  id?:number;
  eventId: number;
  pageId: string;
  elementId: string;
  eventFrom: EventFrom;
  eventSource: EventSource;
  clientSource: ClientSource;
  eventType: EventType;
  eventStatus: EventStatus;
  imgUrl: string;
  eventName: string; // "标记",
  eventDesc: string; // "名称",
  eventRemark: string; // "备注",
  createName: string; //创建人
  label: BusinessLabel[]; // 业务
  createTime: string;
  updateTime: string;
  variable: VariableInfo[];
  ios_test_result?:string;
  ios_developer?:string;
  ios_tester?:string;
  android_test_result?:string;
  android_developer?:string;
  android_tester?:string;
  ios_develop_result?:string;
  android_develop_result?:string;
}


export type TrackEventFormValue = Partial<Omit<ITrackEvent, 'labelId'>> & { labelId?: number[], variableId?: number[] }

export interface TrackEventsSearchParam {
  projectId: number;
  eventFrom: EventFrom[]; // ["custom", "circle"],
  eventSource: EventSource[];// ["page", "element"],
  clientSource: ClientSource[]; // ["h5", "ios"],
  eventType: EventType[]; // ["click", "show"],
  createName?: string[] // ["周洋林"],
  eventStatus: string[] // ["new", "online", "offline"],
  eventDesc: string; // "xxxxx", -- like 关键字
  eventName: string; // "xxxxx", -- like 关键字
  labelId: number[] // [1,2,3]  -- 根据标签查询
}

export interface TrackDetailParams extends TrackEventsSearchParam {
  preciseEventName: string[]
}

export interface UserEventParams extends TrackEventsSearchParam {
  eventId?: string
  pageId: string;
  elementId: string;
  imgUrl: string;
  variableId?: number[]
}


export interface PageEvent extends ITrackEvent {
  eventSource: EventSource.Page
  eventType: EventType.PV
}

export interface ElementEvent extends ITrackEvent {
  eventSource: EventSource.Element
}


export enum EventFrom {
  Custom = "custom", // 埋点事件
  Circle = "circle" // 圈选事件
}

export enum EventSource {
  Page = 'page', // 页面
  Element = 'element' // 元素
}

export enum EventType {
  AS = 'AS', // 应用启动 --AS
  PV = 'PV', // 页面曝光 --PV
  MC = 'MC', // 元素点击 --MC
  MV = 'MV', // 元素曝光 --MV
  PU = 'PU', // PUSH  --PU
  BE = 'BE', // 服务端(API接口)  --BE
  AQ = 'AQ', // 应用退出
  PD = 'PD', // 页面退出
  SC = 'SC'  //系统检查
}


export interface BusinessLabel {
  labelName: string;
  labelId: number;
}

export interface BusinessLabelDetail extends BusinessLabel {
  projectId: number;
  labelAttribute: number;
  labelDesc: string;
  createName: string;
  createId: string;
  createTime: string;
  updateTime: string;
}

export interface AppInfo {
  projectId: number;
  projectName: string; // "咔咔",
  projectScheme: string | AppScheme; // "kaka",
  role: DashboardPermission; // "角色",
  factTableId: number;
  lookupTableIds: number[];
  circleEnable: boolean;
  defaultTimeZone?:string;
}

export enum AppScheme {
  GouGou = 'gougou'
}


export interface EventValidationInfo {
  // todo;
  id: number,
  appScheme: string,
  appName: string,
  eventName: string,
  eventDesc: string,
  reportId: number,
  deviceId: string,
  osName: string,
  eventType: string,
  appVersion: string,
  label: string[],
  imgUrl: string,
  verifyResult: number,
  verifyDesc: string,
  sourceLog: string,
  logTime: string,
  createTime: string;
  variable?:VariableInfo[]
}


export interface DeviceIdInfo {
  reportId: string,
  schema: string,
  deviceId: string
}


export interface EventFormInfo {
  version?:number;
  eventName: string;
  eventRemark: string;
  eventType: string;
  eventDesc: string;
  clientSource: string;
  label: any;
  imgUrl: string;
  eventId: number;
  updateTime?:string;
  variable ?: VariableInfo[]
}


// 新建表单
export interface VariableInfo {
  projectId?:number;
  updateTime?:string;
  variableLevel: string;
  variableDesc: string;
  variableName: string;
  variableType: string;
  variableRemark: string;
  variableStatus: string;
  variableId?:number;
  relationDesc?:string;
  enums?:EnumInfo[] 
}


// 编辑表单
export interface VariableUpdateInfo extends VariableInfo {
  variableId: number,
  eventId: number[]
  updateTime: string;
}

export interface EventInfo {
  eventName: string,
  eventDesc: string,
  eventRemark: string,
  updateTime: string
}

// 列表
export interface VariableListItem extends VariableInfo {
  variableId: number,
  eventRef: [],
}

// 关联列表
export interface CorrelationItem {
  eventId?:number;
  id: number;
  name: string,
  remark: string;
  updateTime: string;
  identification: string;
  enums?:EnumInfo[];
  relationDesc?:string,
  isDifferent?:boolean
}


// 关联下拉
export interface CorrelationSelect extends CorrelationItem {
  selected: boolean,
}

export interface PredefinedMetricInfo {
  id: number;
  alias: string;
  express: string;
  groupable: boolean;
  aggregable: boolean;
  deleted: boolean;
  official: boolean;
  experiment: boolean;
  source_name: string;
  field_type: string;
  data_type: string;
  description: string;
  ck_express: string;
  actor_key: boolean;
  time_key: boolean;
  is_experiment: boolean;
  category_type: number;
  category_order: string;
  samples_default: boolean;
  report_default: boolean;
  table_is: number;
  owner: string
}

export interface LabelParamsInfo {
  projectId: number;
  labelId?: number;
  labelName: string
  labelAttribute: number;
  labelRemark: string;
}

export interface CustomValueFormatter {
  expression: string,
  unit: string
}

export type ValueFormatter = 'number' | 'rate' | CustomValueFormatter;


export interface CalculationMetricCell {
  id?: number
  metric_type: 'custom_metric',
  name: string,
  table: {
    id: number;
  },
  aggregator: {
    func: Func,
    dim?: TableField,
    percent_num?: any
    activity_granularity?: any
    aggregator_title: string;
  },
  filter: Filter;
  description?: string;
  time_override?: any
  actor?: TableField;
  time_offset?: any;
  has_fraction?: boolean
}

export interface Calculation {
  id?: number;
  name: string;
  display_param: {
    format: ValueFormatter
  };
  description: string;
  labelId: number[];
  table_id: number;
  expression: string;
  metrics: CalculationMetricCell[];
  metric_type?: 'composite_metric';
}

export interface CalculationInfo {
  id: number;
  name: string;
  desc: string;
  label: BusinessLabel;
  updater: string;
  creator: string;
  create_time: number;
  update_time: number
}

export interface EventsCombineInfo {
  create_time?:number;
  creator?:string;
  id?:number;
  name?:string;
  official?:boolean;
  table?:string;
  table_id?:number;
  update_time?:number;
  updater?:string;
  label?:BusinessLabel[]
}

export interface EventsCombineDetailInfo{
  id:number;
  description:string;
  name:string;
  table:TableInfo;
  filter: Filter;
  username?:string,
  labelId:number[]
}

export interface EnumInfo{
  eventId?:number;
  variableId?:number;
  enumId?:number;
  enumValue:string;
  enumDesc:string;
}

export interface CreateEnumParams {
  projectId:number;
  eventId:number;
  variableId:number;
  enumValue:string;
  enumDesc:string;
}

export interface TrackEventVersionInfo  extends ITrackEvent{
  version :number;
}


