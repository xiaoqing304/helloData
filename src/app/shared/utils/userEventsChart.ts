import {Filter, TableField, TimeDescription, ViewStyle} from "../../interface/base";
import {TableInfo} from "../../interface/database";
import {DashboardChart} from "../../interface/dashboard";
import {ChartQuery} from "../../interface/query";
import {fixFilterData} from "./unit";

export function getUserEventChartParam(table: TableInfo, start: TimeDescription, end: TimeDescription, timeKey: TableField, actorKey: TableField, userId: string, filters: Filter[]) {
  const filterParams: Filter[] = [
    {
      type: "logical",
      operator: "and",
      child_filters: [
        {
          type: "compare",
          dim: actorKey,
          operator: "eq",
          values: [userId]
        },
        {
          type: "logical",
          operator: "or",
          child_filters: filters
        },
      ]
    },
  ];

  const filterGroup = {
    name: "",
    filter: fixFilterData({
      type: "logical",
      operator: "and",
      child_filters: filterParams
    })
  };
  const query = {
    table: table.id,
    view: "time_line",
    drill_state: {
      cache: true,
      sample: false,
      start: start,
      end: end,
      time_window: "auto",
      granularity: "auto",
      time_compare: null,
      show_time_compare: false,
      show_group_by: true,
      time_key: timeKey,
      actor_key: actorKey,
      table_info: table,
      aggregators: [
        {
          func: "count",
          dim: null,
          aggregator_title: "count",
          percent_num: null
        }
      ],
      filter_type: "basic",
      filter_group: [filterGroup],
      display_param: {
        combine_after_top: 10
      },
      group_by: [timeKey]
    },
    source_page: "explorer",
    dashboard_filter: false,
  } as ChartQuery;
  const queryInfo = JSON.stringify({
    ...query,
    drill_state: {
      ...query.drill_state,
      time_window: ["auto"],
      granularity: ["auto"],
      aggregators: [{
        func: {"alias": "Count Events", "name": "count", "type": "func"},
        dim: null,
        aggregator_title: null,
        percent_num: 0
      }],
      basic_group: filterGroup
    },
    view: 'bar'
  })
  const param = {
    title: "",
    view: "bar",
    status: 1,
    dashboard_id: "",
    chart_id: "",
    chart_size: 12,
    query_params: query,
    chart_params: "{}",
    query_info: queryInfo,
    create_time: 1689232669152,
    update_time: 1689232669152,
    queryView: ViewStyle.time
  } as DashboardChart;
  return param;
}
