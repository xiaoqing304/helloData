import {ChartQuery} from "./query";
import {IconButtonsCfg, ViewStyle} from "./base";

export interface DashboardInfo {
  name: string;
  chart_count: number;
  create_time: number;
  creator: string;
  dashboard_id: string;
  status: number;
  update_time: number;
  action?: IconButtonsCfg[];
  extInfo?: {
    parallelism?: number
  };
}

export interface DashboardDetail {
  dashboard: DashboardInfo;
  charts: DashboardChart[];
}

export interface DashboardChart {
  /** dashboard id */
  dashboard_id: string;
  /** Chart ID */
  chart_id: string;
  /** Chart size, 1 row = 24 */
  chart_size: number;
  /** Chart 位置参数 */
  layout_order: number;
  /** Chart creator */
  creator: string;
  /** 这个chart在dashboard是否展现, 1是，0否 */
  status: number;
  /** Chart 创建时间 */
  create_time: number;
  /** Chart 更新时间 */
  update_time: number;
  /** Chart 内图表类型 */
  view: string;
  /** Chart 查询参数 */
  query_params: ChartQuery;
  /** 标题 */
  title: string;
  /** query info, explore s使用 */
  query_info: string;
  chart_params: string;
  queryView?: ViewStyle
}
