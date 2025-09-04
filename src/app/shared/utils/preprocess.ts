import {ViewStyle} from "../../interface/base";
import DataSet from "@antv/data-set";
import {ChartDataResponse} from "../../interface/response";
import {ChartQueryParamInfo} from "../../interface/query";
import {getDimensionType} from "./dictionary";

export type DataType = 'Linear' | 'Category' | 'Date';

export interface Column {
  name: string;
  alias?: string;
  type: 'Dimension' | 'Axis';
  dataType: DataType;
  axis?: 'x' | 'y';
  channel?: string;
  stack?: boolean;
  state?: any;
  isNumberType?: boolean
  labelFormat?(value: any, location?: string, dataItem?: Record<string, any>): string;
}

interface timeItem{
  time:number;
  desc:string
}
export interface DataSource {
  data: Record<string, any>[];
  columns: Column[];
  columnValues: {[k: string]: any[]};
  timeWindow: number;
  resolution: number;
  [k: string]: any;
  start?:timeItem;
  end?:timeItem
}

export const defaultFormStruct: ChartQueryParamInfo = {
  view: ViewStyle.pie,
  drill_state: {
    aggregators: [],
    group_by: [],
    display_param: {
      combine_after_top: 10
    },
    start: {desc: '', time: Date.now()},
    end: {desc: '', time: Date.now()},
    cache: true,
    sample: true,
  },
  table: 10,
  client_qid: '',
  source_page: ''
}

export function preprocess(responseData: ChartDataResponse, formData: ChartQueryParamInfo = defaultFormStruct): DataSource {
  try {
    console.log('[View]', formData?.realView || formData?.view);
    switch (formData?.realView || formData?.view) {
      case ViewStyle.distribution:
        return preprocessDistributionData(responseData, formData);
      case ViewStyle.samples:
        return preprocessSamplesData(responseData, formData);
      case ViewStyle.retention_matrix:
        return preprocessMatrix(responseData, formData);
      case ViewStyle.retention_tendency:
        return preprocessRetentionTrend(responseData, formData);
      case ViewStyle.funnel:
        return preprocessFunnel(responseData, formData);
      case ViewStyle.funnel_trend:
        return preprocessFunnelTrend(responseData, formData);
      case ViewStyle.table:
        return preprocessDefault(responseData, formData, true);
      case ViewStyle.path:
        return preprocessPath(responseData)
      case ViewStyle.box:
        return preprocessBox(responseData, formData);
      default:
        return preprocessDefault(responseData, formData);
    }
  } catch (e) {
    console.error(e)
    return null;
  }
}

function preprocessBox(responseData, formData, notEllipsis?: boolean, useDoubleYAxis?: string) {
  const dataSource = preprocessDefault(responseData, formData, notEllipsis, useDoubleYAxis);
  return transformBoxData(dataSource, 'measure');
}

export function preprocessPath(data: ChartDataResponse): DataSource {
  const links = data.result[0].links;
  const nodeMap: {[k: string]: any} = {};
  const nodeNames = data.result[0].data.map(i => {
    nodeMap[i.name] = i;
    return i.name
  })
  if (data.result[0].paths) {
    try {
      data.result[0].paths.sort((a, b) => b[0].value - a[0].value)
    } catch (e) {
      console.warn('Sort Failed')
    }
  }
  const nodes: string[] = Array.from(new Set<string>(nodeNames.concat(links.map(i => i.source).concat(links.map(i => i.target)))))
    // @ts-ignore
    .sort((a, b) => parseInt(a) - parseInt(b));
  return {
    data: nodes.map(i => ({name: i, depth: parseInt(i), value: nodeMap[i].value,toolTipValue:nodeMap[i].values})),
    links: links.map(i => ({source: nodes.indexOf(i.source), target: nodes.indexOf(i.target), value: i.value,toolTipValue:i.values})),
    // todo
    columns: [{name: 'name', type: 'Dimension', dataType: 'Category'}],
    columnValues: {name: nodes},
    timeWindow: data.end - data.start,
    resolution: data.end - data.start,
  }
}

export function getTimeColFromQuery(formData): string {
  return formData?.drill_state?.time_key?.alias || 'event_timestamp';
}

export function preprocessDefault(responseData, formData, notEllipsis?: boolean, useDoubleYAxis?: string): DataSource {
  let measureName = '';
  const start = formData.drill_state?.start;
  const end = formData.drill_state?.end
  const topN = formData.drill_state?.display_param?.combine_after_top;
  const compare = formData?.drill_state?.time_compare?.desc;
  let dataColumns: Column[] = [];
  const timeCol = getTimeColFromQuery(formData);
  const groupByDims = responseData?.dims?.filter(i => i !== timeCol);
  const numberCols = formData.drill_state?.group_by?.filter(i =>
    i.alias !== timeCol && isNumberType(i.data_type)).map(i => i.alias);
  if (groupByDims?.length) {
    dataColumns = notEllipsis ? groupByDims.map(i => ({
      name: i,
      type: 'Dimension',
      dataType: 'Category',
      stack: true,
      channel: 'color',
      isNumber: numberCols.includes(i),
      isGroupBy: true
    })) : [
      {
        name: 'dimension',
        type: 'Dimension',
        dataType: 'Category',
        stack: true,
        channel: 'color'
      },
    ]
  }
  if (formData.drill_state?.filter_group?.length > 1) {
    dataColumns.unshift({name: 'group', type: 'Dimension', dataType: 'Category', stack: false, channel: 'shape'})
  }
  if (formData.drill_state?.aggregators || formData.view === ViewStyle.retention_tendency) {
    dataColumns.unshift({name: 'measure', type: 'Dimension', dataType: 'Category', stack: false, channel: 'shape'})
  }
  if (responseData.result[0]?.chart?.[0]?.dim_stable?.length) {
    dataColumns.unshift({name: 'dim_stable', type: 'Dimension', dataType: 'Category', stack: false, channel: 'color'})
  }
  if (compare) {
    dataColumns.push({
      name: 'timeCompare',
      alias: '时间对比',
      type: 'Dimension',
      dataType: 'Category',
      channel: 'shape'
    })
  }

  const tableDataSource: DataSource = {
    timeWindow: +responseData.time_window ? +responseData.time_window : 3600 * 1000 * 24 * 30,
    timezone:responseData?.timezone,
    columnValues: {},
    resolution: +responseData.resolution ? +responseData.resolution : 3600 * 1000 * 24 * 30,
    columns: [
      {name: 'time', type: 'Axis', axis: 'x', dataType: 'Date'},
      {name: 'value', type: 'Axis', axis: 'y', dataType: 'Linear'},
      ...dataColumns
    ],
    data: [],
    topN,
    start,
    end
  }

  const columnValues: {[k: string]: Set<string | number>} = {};
  responseData.result.forEach(res => {
    if (res.status === 'success') {
      fixMeasureName(res.chart, responseData,formData);
    }
  });
  responseData.time.forEach((time, i) => {
    responseData.result.forEach(timeItem => {
      if (timeItem.status !== 'success') {
        return
      }
      const dataItem: { [k: string]: string | number } = {time: time, timeCompare: timeItem.time_compare}
      timeItem.chart.forEach(series => {
        let dataCell = {...dataItem};
        if (notEllipsis && groupByDims.length) {
          // 有维度分拆且完整展示所有维度值时
          const dims = getDimValueName(series['dim_value'], responseData.dims, formData.dimValueMap);
          const group = series['group_name'];
          const measure = series['measure_name'] || responseData['measure_name'];
          const dimVals = dims;
          groupByDims.forEach((key, idx) => {
            dataCell[key] = dimVals[idx];
          })
          dataCell.value = series.values[i];
          if (group) dataCell.group = group
          if (measure) {
            measureName = measureName || measure;
            dataCell.measure = measure
          }
        } else {
          dataCell = {...dataCell, value: series.values[i]}
          if (tableDataSource.columns.some(i => i.name === 'group')) {
            dataCell.group = series['group_name'];
          }
          if (tableDataSource.columns.some(i => i.name === 'measure')) {
            dataCell.measure = series['measure_name'] || responseData['measure_name'];
            measureName = measureName || String(dataCell.measure);
          }
          if (groupByDims?.length) {
            dataCell.dimension = getDimValueName(series['dim_value'], responseData.dims, formData.dimValueMap).toString().replace(/,All others/g, '');
          }
        }
        if (series.dim_stable) {
          dataCell.dim_stable = series.dim_stable?.toString();
        }
        tableDataSource.columns.forEach(i => {
          columnValues[i.name] = columnValues[i.name] || new Set();
          columnValues[i.name].add(dataCell[i.name]);
        })
        tableDataSource.data.push(dataCell)
      })
    })
  })
  if (!columnValues.time) {
    const col = tableDataSource.columns.find(i => i.stack) ||
      tableDataSource.columns.find(i => i.type === 'Dimension' && columnValues[i.name].size > 1)
    if (col) {
      col.axis = 'x';
    }
  }
  if (formData.view !== 'pie' && useDoubleYAxis) {
    return transposeDataSourceByField(tableDataSource, useDoubleYAxis)
  }
  tableDataSource.columnValues = Object.keys(columnValues).reduce((res, k) => ({...res, [k]: Array.from(columnValues[k])}), {})
  return tableDataSource;
}

function getDimValueName(values: string[], dims: string[] = [], obj: {[fieldAlias: string]: {[k: string]: string}} = {}) {
  return values?.map((v, i) => obj[dims[i]]?.[v] || v)
}
function transformBoxData(dataSource: DataSource, field: string) {
  // if (dataSource.columnValues[field].length !== 5) {
  //   console.error('数据格式错误');
  //   return dataSource;
  // }
  const dimensionCol = dataSource.columns.find(i => i.type === 'Dimension' && i.name !== field);
  const records: {[k: string]: Record<string, any>} = {};
  const dataList: Record<string, any>[] = []
  for (const item of dataSource.data) {
    const key = item.time + (dimensionCol ? item[dimensionCol.name] : '');
    if (records[key]) {
      records[key].value.push(item.value);
    } else {
      records[key] = {...item, value: [item.value]};
      dataList.push(records[key]);
    }
  }
  const columns = dataSource.columns.filter(i => i.name !== field);
  return {...dataSource, data: dataList, columns}
}

function fixMeasureName(list: any[], responseData, formData: ChartQueryParamInfo) {
  if (formData.view.includes('funnel')) {
    return;
  }
  const dimsMap: {[k: string]: any[]} = {};
  list.forEach(item => {
    const key = getDimValueName(item.dim_value || [], responseData.dims, formData.dimValueMap).concat(item.group_name ? [item.group_name] : []).join('-');
    dimsMap[key] = dimsMap[key] || [];
    dimsMap[key].push(item)
  });
  Object.keys(dimsMap).forEach((k, i) => {
    renameSameMeasure(dimsMap[k], formData);
  })
}

function renameSameMeasure(chartsData: any[], formData: ChartQueryParamInfo) {
  const measureDatas: {[k: string]: any[]} = {};
  chartsData.forEach((item, i) => {
    measureDatas[item.measure_name] = measureDatas[item.measure_name] || [];
    measureDatas[item.measure_name].push(item)
  })
  Object.keys(measureDatas).forEach(k => {
    if (measureDatas[k].length > 1) {
      measureDatas[k].forEach((item, i) => item.measure_name = (item.measure_name || '') + '(' + (i + 1) + ')')
    }
  });
}

export function preprocessFunnel(responseData, formData) {
  const {dataSource, steps, dimCol } = funnelDataInit(responseData, formData)
  const data = fillFunnelStepData(dataSource.data, steps, []);
  const stable = dataSource.columns.find(i => i.name === 'dim_stable')
  stable.axis = 'x';
  const columns = dataSource.columns.filter(i => i.name === 'dim_stable' || dataSource.columnValues[i.name].length > 1);
  return {...dataSource, data, columns}
}

export function preprocessFunnelTrend(responseData, formData) {
  const {dataSource, steps, dimCol } = funnelDataInit(responseData, formData)
  const data = fillFunnelTrendData(dataSource.data, steps, dimCol.map(i => i.name));
  const res: DataSource = {...dataSource, data, columns: dataSource.columns.filter(i => i.name === 'dim_stable' || !(i.type === 'Dimension' && dataSource.columnValues[i.name].length === 1))};
  res.rateDataSource = transformFunnelRate(res);
  return res
}

export function transformFunnelRate(dataSource: DataSource): DataSource {
  const columns = [...dataSource.columns];
  const data = dataSource.data;
  columns.splice(columns.findIndex(i => i.name === 'value'), 1);
  columns.push({name: 'rate', alias: '转化率', type: 'Axis', axis: 'y', dataType: 'Linear', state: {isPercent: true}});
  const rates = new Set();
  const cols = getDimCols(dataSource);
  let hideTotal = false;
  const rateData = reduceWithPartition(['time', ...cols.map(i => i.name)], data, (res, item) => {
    const rateItem = item.map((e, i) => {
      let rate: number;
      if (!i) {
        rate = e.value ? item[item.length - 1].value / e.value : 0;
      } else {
        rate = item[i - 1].value ? e.value / item[i - 1].value : 0
      }
      rates.add(rate);
      return {...e, rate}
    })
    if (rateItem.length === 2) {
      hideTotal = true;
      return [...res, rateItem[1]]
    } else {
      return [...res, ...rateItem]
    }
  })
  const stableIdx = columns.findIndex(i => i.name === 'dim_stable');
  const columnValues: { [k: string]: any[] } = {...dataSource.columnValues,  rate: Array.from(rates)};
  if (hideTotal) {
    columnValues.dim_stable = columnValues.dim_stable.filter(i => i !== '1');
  }
  columns[stableIdx] = {...columns[stableIdx], state: {isStepRate: true}};
  return {...dataSource, columns, data: rateData, columnValues}
}

function funnelDataInit(responseData, formData) {
  const dataSource = preprocessDefault(responseData, formData);
  if (dataSource.data.every(i => i.dim_stable === '0')) {
    throw new Error('漏斗值为空');
  }
  const steps = formData.drill_state.funnel_param?.detail.steps?.map(i => i.step_title) || [];
  const dimCol = getDimCols(dataSource);
  dimCol.forEach(i => i.name !== 'dim_stable' && (i.channel = 'shape'));
  dataSource.columnValues.dim_stable = steps.map((e, i) => String(i + 1));
  return { dataSource, steps, dimCol}
}

function reduceWithPartition(
  columns: string[],
  data: Record<string, any>[],
  fn: (
    res: Record<string, any>[],
    item: Record<string, any>[],
    index: number,
    partitionKeys: string[],
    rows: {[k: string]: Record<string, any>[]}
  ) =>  Record<string, any>[]
) {
  const view = new DataSet.DataView().source(data).transform({
    type: 'partition',
    groupBy: columns
  });
  return Object.keys(view.rows).reduce((res, k, i, arr) => {
    return fn(res, view.rows[k], i, arr, view.rows)
  }, [])
}

function getDimCols(dataSource: DataSource) {
  return dataSource.columns.filter(i => i.name !== 'dim_stable' && i.type === 'Dimension' && !i.axis
    && dataSource.columnValues[i.name].length > 1);
}

function fillFunnelTrendData(data: Record<string, any>[], steps: string[], orderBy: string[]) {
  return reduceWithPartition(['time'], data, (res, item) => [...res, ...fillFunnelStepData(item, steps, orderBy)])
}

function fillFunnelStepData(data: Record<string, any>[], steps: string[], orderBy: string[]) {
  fillBaseList(data, steps, orderBy);
  const dv = new DataSet.DataView().source(data.filter(i => i.dim_stable !== '0'))
    .transform({
      type: 'fill-rows',
      groupBy: ['dim_stable'],
      orderBy,
      fillBy: 'order'
    })
  return dv.rows
    .map(i => !i.time ? {...data[0], ...i, value: 0} : i)
    .sort((a, b) => a.dim_stable - b.dim_stable);
}

function fillBaseList(data: Record<string, any>[], steps: string[], orderBy: string[]) {
  const base = data.filter(i => orderBy.every(k => i[k] === data[0][k]));
  if (base.length - 1 < steps.length) {
    steps.forEach((k, i) => {
      if (!base.some(record => +record.dim_stable - 1 === i)) {
        data.push({...data[0], dim_stable: String(i + 1), value: 0})
      }
    })
  }
}

export function preprocessRetentionTrend(responseData, formData): DataSource {
  const dataSource = preprocessDefault(responseData, formData);
  const d = transposeDataSourceByField(dataSource, 'measure')
  let columns = d.columns.filter(i => d.columnValues[i.name].length > 1 || ['start', 'end', 'time'].includes(i.name));
  const isFullList = formData.drill_state.display_param.combine_after_top >= 100000000;
  if (!isFullList) {
    columns = columns.filter(i => i.name !== 'start' && i.name !== 'end')
  }
  const retentionTitle = `第 ${formData.drill_state.retention_param.end_action_offset} ${formData.drill_state.retention_param.end_action_time_window === 'day' ? '日' : '小时'}留存率`;
  if (columns.length === 1) {
    columns.push({name: 'retentionTitle', type: 'Dimension', dataType: 'Category'})
    d.columnValues['retentionTitle'] = [retentionTitle]
  }
  d.columnValues = {...d.columnValues, value: [], time: []};
  const timeSet = new Set();
  const valSet = new Set();
  d.data.forEach(item => {
    item.value = item.end && item.start ? item.end / item.start : 0
    item.value = isNaN(item.value) ? 0 : item.value
    item.numerator = item.end;
    item.denominator = item.start;
    item.time = item.time - dataSource.timeWindow;
    valSet.add(item.value);
    timeSet.add(item.time);
    item.retentionTitle = retentionTitle;
  })
  d.columnValues.value = Array.from(valSet);
  d.columnValues.time = Array.from(timeSet);
  columns.push({
    name: 'value',
    type: 'Axis',
    axis: 'y',
    dataType: 'Linear',
    state: {isPercent: true}
  })
  return {...d, columns}
}

export function preprocessMatrix(responseData, formData): DataSource {
  const columns: Column[] = [{
    name: 'time',
    type: 'Dimension',
    dataType: 'Date',
  }]
  const dataList = [];
  const columnValues: { [k: string]: any[] } = {};
  const valCol = Array.from<any>(new Set(responseData.result[0].chart.map(item => item.measure_name)))
    .sort((a, b) => isNaN(a) ? -1 : isNaN(b) ? 1 : a - b)
    .map(i => ({
      name: i,
      type: 'Dimension',
      dataType: 'Linear',
    } as Column));
  columns.push(...valCol);
  const groupNames = new Set();
  responseData.time.forEach((val, i) => {
    columnValues.time = columnValues.time || [];
    columnValues.time.push(val);
    const groups: any = {};
    responseData.result[0].chart.forEach(item => {
      const k = `${item.group_name}-${val}`
      groupNames.add(item.group_name);
      const record = groups[k] = groups[k] || {time: val, group: item.group_name};
      record[item.measure_name] = item.values[i];
      columnValues[item.measure_name] = columnValues[item.measure_name] || [];
      columnValues[item.measure_name].push(item.values[i]);
    })
    dataList.push(...Object.values(groups));
  })
  if (groupNames.size > 1) {
    columns.unshift({
      name: 'group',
      type: 'Dimension',
      dataType: 'Category',
    })
    columnValues.group = Array.from(groupNames);
  }
  return {
    columns,
    data: dataList,
    timeWindow: +responseData.time_window,
    resolution: +responseData.resolution,
    columnValues
  }
}


export function preprocessSamplesData(responseData, formData: ChartQueryParamInfo): DataSource {
  try {
    const columns = responseData.groups.map(i => {
      const field = formData.drill_state.group_by.find(field => i === field.alias);
      const col: Column = {name: i, dataType: 'Category', type: 'Dimension'}
      const timeCol = getTimeColFromQuery(formData)
      if ([timeCol, '__day__', '__hour__'].includes(i)) {
        col.dataType = 'Date';
      } else if (i === 'actor_user_id' || isNumberType(field?.data_type) || ['metric', 'funnel'].includes(getDimensionType(field?.type))) {
        col.dataType = 'Linear';
      }
      return col
    })
    const valueSet: { [k: string]: Set<any> } = {}
    responseData.result.forEach(v => {
      columns.forEach(col => {
        valueSet[col.name] = valueSet[col.name] || new Set()
        valueSet[col.name].add(v[col.name])
      })
    })
    return {
      timeWindow: 0,
      resolution: 0,
      data: responseData.result,
      columns,
      columnValues: Object.keys(valueSet).reduce((res, k) => ({...res, [k]: Array.from(valueSet[k])}), {})
    }
  } catch (e) {
    console.log(e);
  }
}

export function preprocessDistributionData(responseData, formData): DataSource {
  try {
    const dataSource: DataSource = {
      timeWindow: responseData.end - responseData.start,
      columnValues: {},
      resolution: +responseData.resolution,
      columns: [
        {name: 'value', type: 'Axis', axis: 'y', dataType: 'Linear'},
        {
          name: 'timeCompare',
          type: 'Dimension',
          dataType: 'Category',
          channel: 'color',
        },
        {
          name: responseData.groups[0],
          type: 'Dimension',
          dataType: 'Category',
          axis: 'x',
        }
      ],
      data: [],
      topN: Infinity
    }
    if (formData.drill_state.filter_group?.length > 1) {
      dataSource.columns.push({
        name: 'group',
        type: 'Dimension',
        dataType: 'Category',
        channel: 'color'
      })
    }
    responseData.result.forEach(item => {
      dataSource.data.push({
        time: item.data.timestamp + dataSource.timeWindow,
        timeCompare: item.data.timestamp - responseData.start,
        value: item.data.value,
        [responseData.groups[0]]: item.groups[0],
        group: item.chart_index
      })
    })
    const sets: { [k: string]: Set<any> } = {}
    dataSource.data.forEach(item => {
      dataSource.columns.forEach(col => {
        sets[col.name] = sets[col.name] || new Set();
        sets[col.name].add(String(item[col.name]))
      })
    })
    dataSource.columnValues = Object.keys(sets).reduce((res, k) => ({...res, [k]: Array.from(sets[k])}), {})
    return dataSource;
  } catch (e) {
    console.error(e);
  }
}


function isNumberType(type: string): boolean {
  return ["short", "int", "long", "float", "double"].includes(type)
}

export function transposeDataSourceByField(dataSource: DataSource, field: string, setter?: (key: string, record: Record<string, any>, target: Record<string, any>) => void): DataSource {
  if (!dataSource || !dataSource.columns.some(i => i.name === field)) {
    console.error('维度错误')
    return dataSource;
  }
  const valueColumn = dataSource.columns.find(i => i.name === 'value');
  if (!valueColumn) {
    console.error('不存在Value')
    return dataSource;
  }
  const fieldCol = dataSource.columns.find(i => i.name === field);
  const columns = [
    ...dataSource.columns.filter(i => i.name !== 'value' && i.name !== field),
    ...dataSource.columnValues[field].map(i => ({
      ...valueColumn,
      name: String(i),
      alias: fieldCol.labelFormat?.(i)
    }))
  ];
  const indexFields = dataSource.columns.map(i => i.name).filter(i => i !== field && i !== 'value');
  const valueObj = {};
  const dataList = [];
  const fieldsValues = {};
  dataSource.data.forEach(i => {
    const dataItem: Record<string, any> = {};
    let dataKeys = [];
    indexFields.forEach(k => {
      dataItem[k] = i[k]
      dataKeys.push(i[k]);
    })
    const key = dataKeys.join('-');
    const fieldColKey = i[field];
    if (!valueObj.hasOwnProperty(key)) {
      valueObj[key] = dataItem;
      dataItem[fieldColKey] = i.value;
      setter?.(fieldColKey, i, dataItem);
      dataList.push(dataItem);
    } else {
      valueObj[key][fieldColKey] = i.value;
      setter?.(fieldColKey, i, valueObj[key]);
    }
    fieldsValues[fieldColKey] = fieldsValues[fieldColKey] || [];
    fieldsValues[fieldColKey].push(i.value);
  })
  const newDataSource = {
    ...dataSource,
    columns,
    data: dataList.sort((a, b) => a.time - b.time),
    columnValues: {...dataSource.columnValues, ...fieldsValues, yAxis: Object.keys(fieldsValues)}
  };
  if (field === 'timeCompare') {
    calcPercent(newDataSource, ...Object.keys(fieldsValues) as [string, string])
  }
  return newDataSource
}

function calcPercent(dataSource: DataSource, fieldA: string, fieldB: string) {
  dataSource.data.forEach(item => {
    item['_origin_' + fieldB] = item[fieldB];
    item[fieldB] = item[fieldB] === 0 ? (item[fieldA] ? 1 : 0) : (item[fieldA] - item[fieldB]) / item[fieldB]
  })
  const col = dataSource.columns.find(i => i.name === fieldB);
  col.state = {isPercent: true, hasOrigin: true, desc: ` percent\n (当前时间 - ${col.alias || col.name}) / ${col.alias || col.name}`}
}
