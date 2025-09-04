import { FieldCategory, ValueOf } from "../../interface/base";
import { ClientSource, EventStatus, EventType, EventTestResult } from "../../interface/track-meta";
import { swapEnumKV } from "../../shared/utils/dictionary";
import get from 'lodash/get'

export const eventTypeNames = {
  // [EventType.PV]: '曝光',
  // [EventType.MC]: '点击',
  [EventType.AS]: '应用启动',
  [EventType.PV]: '页面曝光',
  [EventType.MC]: '元素点击',
  [EventType.MV]: '元素曝光',
  [EventType.PU]: 'PUSH',
  [EventType.BE]: '服务端(API接口)',
  [EventType.AQ]: '应用退出',
  [EventType.PD]: '页面退出',
  [EventType.SC]: '系统检查'
}

export const eventTestResult = {
  [EventTestResult.True]: '通过',
  [EventTestResult.False]: '失败'
}
export function getEventTypeName(eventType: EventType | string) {
  return eventTypeNames[eventType] || eventType;
}

export function enumList<T extends object, L extends string = 'label', V extends string = 'value'>(
  enumInfo: T, format?: (v: ValueOf<T>) => string, labelKey?: L, valueKey?: V) {
  return Object.values(enumInfo).map(v => (
    { [labelKey || 'label']: format ? format(v) : v, [valueKey || 'value']: v } as Record<L, string> & Record<V, ValueOf<T>>
  ))
}
export function eventTypeList() {
  return enumList(EventType, getEventTypeName)
}

export const eventStatusNames = {
  [EventStatus.New]: '新建',
  [EventStatus.Online]: '上线',
  [EventStatus.Offline]: '下线',
}

export const eventStatusColors = {
  [EventStatus.New]: '#445979',
  [EventStatus.Online]: '#1ab71a',
  [EventStatus.Offline]: '#a27c7c',
}

export function getEventStatusName(status: EventStatus | string) {
  return eventStatusNames[status] || status;
}

export function getEventTestResult(result: EventTestResult | string) {
  return eventTestResult[result] || result
}

export function getEventStatusColors(status: EventStatus) {
  return eventStatusColors[status] || '#888'
}

export function clientSourceList<T extends string = 'label'>(labelKey?: T) {
  return enumList(ClientSource, getClientSourceName, labelKey)
}

export function getClientSourceName(clientSource: ClientSource | string) {
  if (clientSource?.includes(',')) {
    return clientSource.split(',').map(v => getClientSourceName(v)).join(', ')
  }
  return swapEnumKV(ClientSource)[clientSource] || clientSource
}

export const defaultConfig = {
  [FieldCategory.EventVar]: [
    { name: '名称', key: 'variableDesc', type: 'text' },
    { name: '标识符', key: 'variableName', type: 'text' },
    { name: '描述', key: 'variableRemark', type: 'text' },
    {
      name: '类型',
      key: 'variableType',
      type: 'labelOption',
      labelOption: { STRING: '字符串', DOUBLE: '小数', INT: '整数' }
    },
  ],
  [FieldCategory.DiyIden]: [
    { name: '名称', key: 'alias', type: 'text' },
    { name: '描述', key: 'description', type: 'text' },
    { name: '指标定义', key: 'define', type: 'define' },
    { name: '数值格式', key: 'format', type: 'format' },
  ],
  [FieldCategory.PredefineFilter]: [
    { name: '名称', key: 'alias', type: 'text' },
    { name: '描述', key: 'description', type: 'text' },
    { name: '编辑', key: 'define', type: 'define' },
    { name: '', key: 'predefinedFilter', type: 'predefinedFilter' },
  ],
  [FieldCategory.CircleEvent]: [
    { name: '名称', key: 'eventDesc', type: 'text' },
    { name: '标识符', key: 'eventName', type: 'text' },
    { name: '类型', key: 'eventType', type: 'labelOption', labelOption: eventTypeNames },
    { name: '描述', key: 'eventRemark', type: 'text' },
    { name: '埋点图片', key: 'imgUrl', type: 'img' },
    { name: '业务', key: 'label', type: 'tag' },
  ],
  [FieldCategory.TrackEvent]: [
    { name: '名称', key: 'eventDesc', type: 'text' },
    { name: '标识符', key: 'eventName', type: 'text' },
    { name: '类型', key: 'eventType', type: 'labelOption', labelOption: eventTypeNames },
    { name: '描述', key: 'eventRemark', type: 'text' },
    { name: '埋点图片', key: 'imgUrl', type: 'img' },
    { name: '业务', key: 'label', type: 'tag' },
  ],
  [FieldCategory.DerivedColumn]: [
    { name: '名称', key: 'alias', type: 'text' },
    { name: '英文', key: 'source_name', type: 'text' },
    { name: '类型', key: 'data_type', type: 'text' },
    { name: '描述', key: 'description', type: 'text' },
    { name: '编辑', key: 'define', type: 'define' },
  ],
  [FieldCategory.DerivedColumn]: [
    { name: '名称', key: 'alias', type: 'text' },
    { name: '英文', key: 'source_name', type: 'text' },
    { name: '类型', key: 'data_type', type: 'text' },
    { name: '描述', key: 'description', type: 'text' },
    { name: '编辑', key: 'define', type: 'define' },
  ],
  [FieldCategory.CompositeMetric]: [
    { name: '名称', key: 'alias', type: 'text' },
    { name: '英文', key: 'source_name', type: 'text' },
    { name: '类型', key: 'data_type', type: 'text' },
    { name: '描述', key: 'description', type: 'text' },
    { name: '编辑', key: 'define', type: 'define' },
  ]
}
export const ectraConfig = {
  [FieldCategory.EventVar]: [{
    name: '关联事件', key: 'event', type: 'table'
  }],
  [FieldCategory.TrackEvent]: [
    {
      name: '趋势', key: 'trend', type: 'trend'
    },
    {
      name: '关联变量', key: 'variable', type: 'table'
    },
  ],
  [FieldCategory.CircleEvent]: [
    {
      name: '趋势', key: 'trend', type: 'trend'
    },
  ],
  [FieldCategory.CombineEvent]: [
    {
      name: '趋势', key: 'trend', type: 'trend'
    },
  ]
}


export function getValueFromJSON(json: string, key: string, defaultVal?: any) {
  try {
    return get(JSON.parse(json), key)
  } catch (e) {
    return defaultVal
  }
}

export function diffArray(a, b) {
  let tableData = a.map(item => {
    let found = b.find(bItem => bItem.id == item.id);
    let newItem = found ?  { ...item,relationDesc:{value : item.relationDesc,diff:false},diff:false } : {...item,diff:true,relationDesc:{value : item.relationDesc,diff:true}};
    if (found && item.relationDesc !== found.relationDesc) {
      newItem.relationDesc.diff = true
    }
    if (item.enums) {
      newItem.enums = item.enums.map(eItem => {
        if (!found || !found.enums) {
          return { ...eItem,enumDesc: {value:eItem.enumValue,diff: true},enumValue: {value:eItem.enumValue,diff: true}, diff: true };
        }
        let foundEnum = found.enums.find(fEItem => fEItem.enumValue === eItem.enumValue);
        if (foundEnum) {
           if (eItem.enumValue !== foundEnum.enumValue) {
            let newE =  { ...eItem,enumValue: {value:eItem.enumValue,diff: true},enumDesc: {value:eItem.enumValue,diff: false}  };
            if (eItem.enumDesc !== foundEnum.enumDesc) {
              newE =  { ...newE,enumDesc: {value:eItem.enumValue,diff: true} };
            }
            return newE
           }
           return {...eItem,enumDesc: {value:eItem.enumValue,diff: false},enumValue: {value:eItem.enumValue,diff: false} }
        } 
        else {
          if (eItem.enumValue !== foundEnum?.enumValue) {
            let newE =  { ...eItem,enumValue: {value:eItem.enumValue,diff: true},enumDesc: {value:eItem.enumValue,diff: false}  };
            if (eItem.enumDesc !== foundEnum?.enumDesc) {
              newE =  { ...newE,enumDesc: {value:eItem.enumValue,diff: true} };
            }
            return newE
           }
           return {...eItem,enumDesc: {value:eItem.enumValue,diff: false},enumValue: {value:eItem.enumValue,diff: true} }
        }
      });
    }
    return newItem;
  });

  return tableData
}


export function transformArray(arr1) {
  let arr2 = JSON.parse(JSON.stringify(arr1)); // 使用深拷贝，避免直接修改原始数据
  for (let i = 0; i < arr2.length; i++) {
   let nextLabelIds = i < arr2.length - 1 ? arr2[i+1].label.map(label => label.labelId) : [];
   arr2[i].label.forEach(label => {
     if (!nextLabelIds.includes(label.labelId)) {
       label.diff = true;
     }
   });
  }
  return arr2;
 }
