import {TableField} from "./base";

export interface ExaminationOrderDetail {
  jira_link: string,
  name: string,
  id: number,
  crowd_id: number,
  steps: ExaminationOrderStep[],
  current_operator: string,
  suggest: { type: string; detail: string }[],
  status: ExaminationOrderStatus
}

export interface ExaminationOrderStep {
  comment: string,
  candidates: {
    ldap_name: string;
    name: string;
    role: string;
  }[],
  operation: string;
  operator: string;
  timestamp: number;
}

export interface ExaminationOrder {
  creator: string;
  create_time: number;
  name: string;
  id: number;
  processor: string;
  process_time: number;
  status: ExaminationOrderStatus;
}

export enum ExaminationOrderStatus {
  Processing = 'processing',
  Passed = 'passed',
  Rejected = 'rejected',
}

export const ExaminationOrderStatusName = {
  processing: '待审批',
  passed: '审批通过',
  rejected: '审批驳回'
}

export interface CrowdListItemModel {
  api_tag: string;
  owner?: string;
  update_time?: number;
  create_time?: number;
  name: string;
  id: number;
  crowd_size?: number;
  type?: string;
  status?: string;
  api_status?: string;
  updater?: string;
  creator?: string;
}

export interface table_fields {
  id: number;
  alias: string;
  expression: string;
  groupable: Boolean;
  aggregable: Boolean;
  source_name: string;
  field_type: string;
  data_type: string;
  description: string;
  actor_key: Boolean;
  time_key: Boolean;
  samples_default: Boolean;
  table_id: number;
}

// 事件参数
export interface EventParams {
  parameterName: string;
  required: Boolean;
}

// 事件基类
export interface EventModel {
  businessParameters: Array<EventParams>;
  id: number;
  appName: string;
  businessType: string;
  projectType: string;
}

// 页面事件
export interface PageViewModel extends EventModel {
  pageName: string;
  pageIdentifier: string;
  pageDesc: string;
}

// 模块事件
export interface ModuleEventModel extends EventModel {
  moduleName: string;
  moduleIdentifier: string;
  moduleDesc: string;
  moduleEvents: Array<ModuleSubTypeModel>;
  moduleType: string; //For Other Events
}

// 模块事件子类型
export interface ModuleSubTypeModel {
  moduleEventType: string;
  moduleEventId: string;
  moduleEventName: string;
}

// 员工信息
export interface EmployeeModel {
  employeeName: string;
  employeeLdapName: string;
  mobileNumber: string;
}

export interface MercuryEnumTypeModel {
  key: string;
  name: string;
}

export interface CrowdNameSpaceModel {
  owner: string;
  update_time: number;
  create_time: number;
  name: string;
  alias: string;
  datasource_id: number
}

// 基础分析结果 model
export interface CrowdBasicAnalysisResultModel {
  crowd_users: number;
  vs_crowd_users: number;
  coincide_users: number;
  all_users: number;
  crowd_users_30_days: number;
  crowd_users_7_days: number;
  vs_crowd_users_30_days: number;
  vs_crowd_users_7_days: number;
}

// 业务类型
export interface BusinessTypeModel extends MercuryEnumTypeModel {
}

// AppName
export interface AppTypeModel extends MercuryEnumTypeModel {
}


export interface CrowdTableInfo {
  alias: string;
  lookup_table_id: string;
  id: number;
  fact_table_id: number;
}

export interface CrowdHistory {
  operator: string; // 编辑人
  timestamp: number; // 时间戳
  desc: string;
  detail: any;
}

export interface CrowdListDataItem extends TableField {
  id: number,
  cohortIds: string;
  nameSpace: string;
  nameSpaceZh: string;
  name: string;
  managers: string;
  creator: string;
  createTime: number;
  updater: string;
  updateTime: number
  expiredTime: number;
  crowdType: number;
  crowdStatus: number;
  crowdSize: number;
  needApiService: boolean;
  ruleForRedis: string;
  ruleForThor: string;
  extInfo: string;
  comment: string;
  userListTag: string
  experimentId: string;
  columnIds: string;
  additionColumnNum: number
  datasourceId: number
}

export interface userIdModel {
   user_id : string
 }
 interface totalModel{
  totalSize:number
 }

 export interface userIdListModel  {
  columns:Object
  users:userIdModel[]
  meta : totalModel
 }

 export interface userInfoModel{
  alias:string
  value:string
 }

 export interface EventFlowModel{
  事件时间:string
  访客ID:string
  user_id:string
  log_sort_timestamp:string
  用户ID:string
  事件名称:string
  设备名称:string
  设备型号:string

 }
