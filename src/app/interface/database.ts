export enum TableType {
  DimDaily = 'dim_daily',
  DimLatest = 'dim_latest',
  Fact = 'fact'
};

export enum TableStatus {
  Loading = 'loading'
}

export interface TableInfo {
  "id": number;
  "alias": string;
  "type": TableType;
  "status": TableStatus;
  "table_name": string;
  "dt_column": string;
  "actor_columns": string[];
  "timestamp_column": string,
  "json_columns": string;
  "event_column": string;
  "bucket_num": number;
  "file_num": number;
  "start_time": string;
  "end_time": string;
  "wiki_url": string;
  "comment": string;
  "derive_sql": string;
  in_clickhouse: boolean;
  "category_info": {[k: string]: FieldCategoryInfo};
}

export interface FieldCategoryInfo {
  name: string;
  uneditable?: boolean;
  id?: number;
  color?: string;
  sort?: number;
}
