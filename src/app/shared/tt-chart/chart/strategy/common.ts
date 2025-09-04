import {
  ChannelFields,
  ChannelStrategy,
  Column,
  DataSource,
  FieldValuePropMap,
  PropStrategyCfg,
  PropsValuesCfg
} from "../interface";
import {cartesian} from "../utils";

export function createChannelStrategy(channelFields: ChannelFields, map: FieldValuePropMap, propsValues: PropsValuesCfg): ChannelStrategy {
  const strategy: ChannelStrategy = {};
  Object.keys(channelFields).forEach(channel => {
    strategy[channel] = !channelFields[channel]?.length ? () => propsValues[channel][0] :
      defaultStrategy(channel, channelFields[channel], map);
  })
  return strategy
}

export function defaultStrategy(channel: string, fields: string[], map: FieldValuePropMap) {
  return (data: Record<string, any>, yAxisField) => {
    const key = createFieldValueKey(fields, fields?.map(k => k === 'yAxis' ? yAxisField : data?.[k]))
    return map[key]?.[channel]
  }
}

export function createFieldPropValueMap(dataSource: DataSource, channelFields: ChannelFields, propsValues: PropsValuesCfg, customCfg: PropStrategyCfg[]): FieldValuePropMap {
  const res: FieldValuePropMap = {};
  Object.keys(channelFields).forEach(channel => {
    if (!channelFields[channel]?.length) return;
    const values = cartesian(channelFields[channel]?.map(i => dataSource.columnValues[i]) || []);
    values.forEach((item, index) => {
      const key = createFieldValueKey(channelFields[channel], item);
      res[key] = res[key] || {};
      const customProp = getCustomCfg(channel, channelFields[channel], item, customCfg);
      res[key][channel] = customProp || propsValues[channel][index % propsValues[channel].length];
    })
  })
  return res;
}

export function getCustomCfg(channel: string, fields: string[], values: string[], customCfg: PropStrategyCfg[]) {
  if (!customCfg) return;
  const cfg = customCfg.find(i => {
    return Object.keys(i.condition).every(k => {
      const idx = fields.indexOf(k);
      if (idx >= 0) {
        return values[idx] === i.condition[k]
      } else {
        return false
      }
    })
  })
  return cfg?.[channel]
}

export function columnsInit(dataSource: DataSource) {
  const yCols: Column[] = [];
  const xCols: Column[] = [];
  let dimensionCols: Column[] = [];
  dataSource.columns.forEach(column => {
    if (column.axis === 'x') {
      xCols.push(column)
    } else if (column.axis === 'y') {
      yCols.push(column)
    } else if (column.type === 'Dimension') {
      dimensionCols.push(column);
    }
  })
  if (!xCols.length) {
    const defaultX = dataSource.columns.find(i => i.type === 'Axis' && !yCols.includes(i));
    xCols.push(defaultX || dimensionCols[0])
  }
  if (!yCols.length) {
    yCols.push(dataSource.columns.find(i => i.type === 'Axis' && !xCols.includes(i)))
  }
  if (dimensionCols.some(i => dataSource.columnValues[i.name].length > 1)) {
    dimensionCols = dimensionCols.filter(i => dataSource.columnValues[i.name].length > 1)
  }
  return {
    xColumns: xCols,
    yColumns: yCols,
    dimensions: dimensionCols,
  }
}

export function createFieldValueKey(fields: string[], values: string[]): string {
  return fields?.map((field, i) => field + '-' + values[i]).join('-')
}

export function useColor20(dataSource: DataSource, channelFields: ChannelFields): boolean {
  return channelFields?.color?.reduce((total, k) => total * dataSource.columnValues[k].length, 1) > 10;
}
