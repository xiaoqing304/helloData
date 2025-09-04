import {Column, DataSource} from "../tt-chart/chart";
import {dateMoment} from "../tt-chart/chart/utils";
import {formatNumber} from "./unit";
import {ChartState, ViewStyle} from "../../interface/base";
import {ChartQueryParamInfo} from "../../interface/query";
import {getTimeColFromQuery} from "./preprocess";
import {equalObj} from "./generator";
import pick from 'lodash/pick'
import {timeCompareDescToZh} from "./date";

export function preprocessData(responseData, numberFormat, formData, notEllipsis?: boolean, useDoubleYAxis?: string): DataSource {
  try {
    const dataSource = responseData.dataSource as DataSource;
    setFormatFn(dataSource, responseData, numberFormat, formData);
    if (formData.view !== 'pie' && useDoubleYAxis) {
      return transposeDataSourceByField(dataSource, useDoubleYAxis)
    }
    return dataSource;
  } catch (e) {
    console.error(e)
  }
}

function setFormatFn(dataSource: DataSource, responseData, numberFormat, formData: ChartQueryParamInfo) {
  dataSource.columns.forEach(col => {
    switch (col.name) {
      case 'value':
        if (formData.view === ViewStyle.retention_tendency) {
          col.labelFormat = value => formatNumber(value * 100) + '%';
        } else {
          col.labelFormat = numberFormat;
        }
        break;
      case 'rate':
        col.labelFormat = value => formatNumber(value * 100) + '%';
        break;
      case 'name':
        if (formData.view === ViewStyle.path) {
          col.labelFormat = (value, position) =>
            ['tooltip', 'chart'].includes(position) && value?.replace(/^\d+#/, '') || value;
        }
        break;
      case 'timeCompare':
        const compare = timeCompareDescToZh(formData?.drill_state?.time_compare?.desc);
        const measureName = formData.view === ViewStyle.retention_tendency ? '当前' : formData.view === ViewStyle.distribution ? responseData.aggregators[0] : responseData.result?.[0]?.chart?.[0].measure_name;
        col.labelFormat = (v) => +v ? compare : measureName;
        break;
      case 'group':
        if (formData.view === ViewStyle.distribution) {
          col.labelFormat = (value) => responseData.filter_groups[value]?.group_name || value;
        }
        break;
      case 'dim_stable':
        if (formData.view.includes('funnel')) {
          const steps = formData.drill_state.funnel_param?.detail.steps?.map(i => i.step_title) || [];
          const formatFn = value => `${value}. ${steps[value - 1] || ''}`;
          if (col.state?.isStepRate) {
            col.labelFormat = (value) => +value > 1 ? `${formatFn(value - 1)} -> ${formatFn(value)}` : '总体转化';
          } else {
            col.labelFormat = formatFn;
          }
        }
        break;
      default:
        const timeCol = getTimeColFromQuery(formData)
        if ([timeCol, '__day__', '__hour__'].includes(col.name)) {
          col.labelFormat = v => dateMoment(v).format('YYYY/MM/DD HH:mm:ss.SSS')
        }
    }
  })
  if (formData.view !== ViewStyle.retention_matrix) {
    dataSource.columns.sort((a, b) => {
      if (a.axis === 'x' || a.dataType === 'Date' || b.axis !== 'x' && b.dataType === 'Linear' && a.dataType !== 'Linear') {
        return -1;
      } else {
        return 1;
      }
    })
  }
  if (dataSource.rateDataSource) {
    setFormatFn(dataSource.rateDataSource, responseData, numberFormat, formData)
  }
}

export function transposeDataSourceByField(dataSource: DataSource, field: string) {
  if (!dataSource || !dataSource.columns.some(i => i.name === field)) {
    console.error('维度错误')
    return dataSource;
  }
  const valueColumn = dataSource.columns.find(i => i.name === 'value');
  const fieldColumn = dataSource.columns.find(i => i.name === field);
  if (!valueColumn) {
    console.error('不存在Value')
    return dataSource;
  }
  const columns = [
    ...dataSource.columns.filter(i => i.name !== 'value' && i.name !== field),
    ...dataSource.columnValues[field].map(i => ({
      ...valueColumn,
      name: String(i),
      alias: fieldColumn.labelFormat ? fieldColumn.labelFormat(i) : String(i),
      labelFormat: (v, p, d) => valueColumn.labelFormat(v, p, {...d, [field]: i})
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
    if (!valueObj[key]) {
      valueObj[key] = dataItem;
      dataItem[fieldColKey] = i.value;
      dataList.push(dataItem);
    } else {
      valueObj[key][fieldColKey] = i.value;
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
  col.labelFormat = (v) => formatNumber(v * 100) + '%'
  col.state = {hasOrigin: true, desc: ` percent\n (当前时间 - ${col.alias || col.name}) / ${col.alias || col.name}`}
}

export function transformToRetentionLine(dataSource: DataSource, state: ChartState, endTime: number): DataSource {
  const {checked = []} = state || {};
  const dimCols = dataSource.columns.filter(i => i.dataType !== 'Linear').map(i => ({...i} as Column))
  const dimColNames = dimCols.map(i => i.name);
  const columns: Column[] = [
    {name: 'retDay', type: 'Axis', axis: 'x', dataType: 'Category'},
    ...dimCols,
    {name: 'rate', type: 'Axis', axis: 'y', dataType: 'Linear', state: {isPercent: true,}, labelFormat: v => formatNumber(v * 100) + '%'}
  ]
  const startCol = dataSource.columns.find(i => i.dataType === 'Linear').name;
  const retDayCols = dataSource.columns.filter(i => i.dataType === 'Linear' && +i.name > 0)
  const columnValues = dimColNames.reduce((res, col) => {
    res[col] = checked.map(i => i[col]).filter(i => i !== undefined);
    return res;
  }, {} as DataSource['columnValues'])
  columnValues.retDay = retDayCols.map(i => i.name);
  const data = [];
  const values = new Set();
  dataSource.data.forEach(item => {
    if (checked.some(i => equalObj(i, item, dimColNames))) {
      const record = pick(item, dimColNames.concat(startCol));
      const startNum = item[startCol];
      retDayCols.forEach(col => {
        const end = item[col.name]
        let value = end / startNum
        value = isNaN(value) ? 0 : value;
        if (dateMoment(item.time).add(+col.name * dataSource.timeWindow).isAfter(endTime)) {
          value = null;
        } else {
          values.add(value)
        }
        data.push({...record, retDay: col.name, rate: value, start: startNum, end});
      })
    }
  })
  columnValues.value = Array.from(values);
  return setRetentionTimeFormat({
    ...dataSource,
    columns,
    data,
    columnValues,
    isRetentionLine: true
  })
}

function setRetentionTimeFormat(dataSource: DataSource) {
  const date = dataSource.columns.find(i => i.dataType === 'Date');
  date.labelFormat = value => dateMoment(value).subtract(dataSource.timeWindow).format('YYYY/MM/DD')
  return dataSource
}


export function loop<T extends object>(item: T, cb: (i: T, parent?: T) => any) {
  if (item.hasOwnProperty('children')) {
    // @ts-ignore
    (item.children as T[])?.forEach(i => {
      cb(i, item);
      loop(i, cb);
    })
  }
}
