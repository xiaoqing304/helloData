export type AlarmType = 'stats' | 'thor';

export enum AlarmStatus {
  INIT= -1,
  ON,
  OFF,
  DEPOLYING,
  FAILED,
  DATA_FETCH_FAILED
}

export interface AlarmMetric {
  name: string;
  dashboard_uri: string;
  type: AlarmType;
  extras: any;
  dims: string[];
}

export interface AlarmRule {
  id?:number;
  itemsId?:number;
  tsp_metrics_expression?:string;
  compare_offset: string;
  lower_bound: string | number | null;
  upper_bound: string | number | null;
  silence_range_end_time?: number;
  silence_range_start_time?: number;
}

export interface AlarmParams {
  metrics_name: string;
  metrics_dashboard_uri: string;
  metrics_type: string
  extras: string;
  metric?: AlarmMetric;
  rule: AlarmRule;
  recipient: string[]; // 报警接收者
  administrator: string;
  notification: number;
  name: string;
}

export const HELLO_DATA_PUSH = "hello-data-push";
export const HELLO_DATA = "hello-data";

export interface AlarmInfo extends AlarmParams {
  id: number;
  tsp_id: number;
  status: AlarmStatus;
  description: string;
  creator: string;
}

export interface AlarmRecord {
  data_time: string;
  label: string;
  time: string;
  diff_value: number;
  status: number;
  alarm: AlarmInfo;
}

export interface AlarmExtras {
  group_by: boolean;
  chart: string;
  dashboard: string;
  metric_type: 'compare_original' | 'compare_percent' | 'compare_diff';
  has_compare: boolean;
  compare_desc: string;
  unit?: 'percent' | 'number'
}

export interface ReporterExtras {
  crontab: string;
  access_token: string;
  secret: string;
  dashboard: string;
  sso_account: string;
}

export interface ScheduleRecord {
  start: number;
  end: number;
  status: 1 | 0; // 0 失败 1 成功
  name: string;
  [k: string]: any;
}
