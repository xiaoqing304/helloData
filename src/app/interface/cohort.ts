import {Filter, Func, Table, TableField} from "./base";

export enum CohortTimeType {
  Current = 'current',
  Given = 'given',
  Daily = 'daily'
}

export enum CohortTimeUnit {
  Days = 'Days',
  Weeks = 'Weeks',
  Hours = 'Hours'
}

export enum CohortTrigger {
  Yes = 'yes',
  No = 'no'
}

export interface CohortFilter extends Filter {
  filter_time_desc?: {
    type: CohortTimeType,
    start: number,
    end: number,
    granularity: {
      time: number,
      desc: string
    }
  }
}

export type TimeOverrideUnit = 'minute'| 'day' | 'hour' | 'week'  

export interface TimeOverride {
  start?: number;
  end?: number;
  start_time_window?: TimeOverrideUnit; // day
  end_time_window?: TimeOverrideUnit; // day
  start_offset?: number; // -7
  end_offset?: number; // 0
  startOf?: TimeOverrideUnit; // day / week hour
  endOf?: TimeOverrideUnit; // day / week hour;
}

export interface CohortParam {
  id?: number;
  name?: string;
  description?: string
  run_now?: boolean;
  unsaved?: boolean;
  actor: TableField;
  aggregator: {
    func: Func,
    dim?: TableField,
    activity_granularity?: string
  }
  cohort_filter: CohortFilter;
  filter: Filter;
  table: Table;
  time_override?: TimeOverride;
  time_filter?: {
    start: number;
    end: number;
    time_range_desc: string;
  }
}
