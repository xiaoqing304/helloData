import {AbstractControl, FormArray, FormControl, FormGroup} from '@angular/forms';
import {getRelativeTimeReg, getTimeDict, isAbsoluteTime} from './dictionary';
import {deepCopy} from '@delon/util';
import {DatePipe} from '@angular/common';
import {createDateInstance} from './date';
import * as moment from 'moment';
import {Filter, FilterGroup, FilterType, TableField, timeEnum, TimeField, ViewStyle} from "../../interface/base";
import {TimeOverride, TimeOverrideUnit} from "../../interface/cohort";
import {getAbsoluteMoment} from "../time-override-picker/common";
import momentTz from 'moment-timezone';

const datePipe = new DatePipe('en-US');

export function getDigit(integer: number) {
  let digit = -1;
  while (integer >= 1) {
    digit++;
    integer = integer / 10;
  }
  return digit;
}

export function isBlank(x: any) {
  if (x === null || x === '' || x === false || x === undefined || x.length === 0) {
    return true;
  }
  return false;
}

export function isRelativeTime(x: string) {
  var regexDic = getRelativeTimeReg()
  return x === regexDic.date_now || regexDic.precise_aligned_reg.test(x)
}

export function timeDescArray2Value(arr) {
  return arr.length === 1 ?
    arr[0] :
    arr[1] * getTimeDict()[arr[0]]
}

export function fixBasicGroupFilterDuplicate(formData) {
  // 兼容老查询
  if (!formData.view.includes('retention') && !isABExplore(formData) &&
    formData?.drill_state?.filter_type === 'basic' && formData?.drill_state?.basic_group?.filter?.child_filters?.length
  ) {
    formData.drill_state.filter_group = []
  }
  return formData;
}

export function isABExplore(params: any) {
  return params?.drill_state?.ab_setting?.experiment
}

export function getValid(opt: any, cohortId?: string) {
  const formCopy = deepCopy(opt);

  formCopy['drill_state']['start']['time'] = relativeTime2Timestamp(formCopy['drill_state']['start']['desc'])
  formCopy['drill_state']['end']['time'] = relativeTime2Timestamp(formCopy['drill_state']['end']['desc'])
  // 毫秒转换
  formCopy['drill_state']['time_window'] = timeDescArray2Value(formCopy['drill_state']['time_window']);
  formCopy['drill_state']['granularity'] = timeDescArray2Value(formCopy['drill_state']['granularity']);

  // aggregator转换
  formCopy['drill_state']['aggregators']
    ?.filter(x => !isBlank(x['func'])).map(x => {
    if (x['func']['type'] === 'func') {
      // func为function
      x['func'] = x['func']['name'];
      x['aggregator_title'] = x['func'] === 'count' ? x['func'] : `${x['func']} ${x['dim']?.['alias']}`;
    } else {
      // func为metric
      x['dim'] = {...x['func'], identifier: x['func']['id'], type: x['func']['field_type']};
      x['aggregator_title'] = x['func'].alias;
      x['func'] = null;
    }
  });

  if (formCopy.drill_state.filter_type === 'basic' && ![ViewStyle.retention_tendency, ViewStyle.retention_matrix].includes(formCopy['view'])) {
    formCopy.drill_state.filter_group = []
  }

  /** cohort filter values展示cohort name，传递cohort id */
  if (cohortId) {
    formCopy['drill_state']['filter_group'][0]['filter']['child_filters'][0]['values'] = [cohortId];
  }
  /** groupby添加默认time */
  if (formCopy['view'] === ViewStyle.time) {
    formCopy['drill_state']['group_by'] = [...formCopy['drill_state']['group_by'], formCopy['drill_state']['time_key']];
  } else if (formCopy['view'] === ViewStyle.samples) {
    /** samples 传入 空 array */
    formCopy['drill_state']['aggregators'] = [];
  }

  const {retentionStartFilter, retentionEndFilter} = formCopy['drill_state']
  if ([ViewStyle.retention_tendency, ViewStyle.retention_matrix].includes(formCopy['view'])) {
    retentionStartFilter.name = 'start';
    retentionEndFilter.name = 'end';
    if (formCopy['drill_state']['filter_group'][0] && !formCopy['drill_state']['basic_group']?.filter?.child_filters?.length) {
      // formCopy['drill_state']['filter_group'][0].name = 'common'
      formCopy['drill_state']['basic_group'] = formCopy['drill_state']['filter_group'].pop();
    }
    formCopy['drill_state']['filter_group'].unshift(retentionEndFilter);
    formCopy['drill_state']['filter_group'].unshift(retentionStartFilter);
    formCopy['drill_state']['aggregators'] = [{
      func: 'count_distinct',
      dim: formCopy['drill_state']['actor_key'],
      aggregator_title: 'count_distinct actor_user_id'
    }];
    formCopy.drill_state.time_window = formCopy.drill_state?.retention_param?.end_action_time_window === 'hour' ?
      3600 * 1000 : 3600 * 1000 * 24;
    formCopy['drill_state']['group_by'] = [
      ...(formCopy['view'] === ViewStyle.retention_tendency && formCopy['drill_state']['group_by'] || []),
      formCopy['drill_state']['time_key']
    ];
  }
  if (retentionStartFilter && retentionEndFilter) {
    delete formCopy['drill_state']['retentionStartFilter']
    delete formCopy['drill_state']['retentionEndFilter']
  }

  if (formCopy['view'].includes('funnel')) {
    formCopy['drill_state']['aggregators'] = [{
      func: 'count_distinct',
      dim: formCopy['drill_state']['actor_key'],
      aggregator_title: 'count_distinct actor_user_id'
    }];
    formCopy['drill_state']['group_by'] = [
      ...(formCopy['drill_state']['group_by'] || []),
      formCopy['drill_state']['time_key']
    ];
  }
  return formCopy;

}

export function fixEmptyFilterGroup(groups: FilterGroup[]) {
  groups = groups?.filter(i => i)
  if (!groups?.length) {
    return []
  }
  const res = [];
  for (let i = 0; i < groups.length; i++) {
    if (groups[i].disClear) {
      res.push(groups[i])
      continue;
    }
    const group = {...groups[i]};
    group.filter = fixFilterData(group?.filter)
    if (group.filter) {
      res.push(group)
    }
  }
  return res;
}


export function fixFilterData(filter: Filter): Filter {
  if (!filter) return;
  switch (filter.type) {
    case "logical":
      const children = filter.child_filters?.map(i => fixFilterData(i)).filter(i => i);
      return children?.length ? {type: FilterType.Logical, operator: filter.operator, child_filters: children} : null;
    case "compare":
      if (!filter.dim || !filter.operator || !filter.values || !filter.values.length) {
        return null
      } else {
        return {...filter};
      }
    case "predefine":
      if (!filter.dim || filter.dim.type !== 'predefine_filter') {
        return null
      } else {
        return {dim: filter.dim, type: FilterType.Predefine, operator: filter.operator}
      }
  }
}

export function markAsDirtyDeep(control: AbstractControl, name = '提交') {
  if (control) {
    control.markAsDirty();
    control.updateValueAndValidity({onlySelf: true, emitEvent: true});
    if (control.status === 'INVALID') {
      console.warn(`${name}数据不合格`);
    }
    if (control.hasOwnProperty('controls')) {
      const ctrl = (control as FormArray | FormGroup).controls as any;
      for (const inner in ctrl) {
        if (ctrl.hasOwnProperty(inner)) {
          markAsDirtyDeep(ctrl[inner], inner);
        }
      }
    }
  }
}

/**
 * 将数字转换为K,M,B,T形式
 * @param num 输入
 * @param decPlaces 保留有效数字
 */
export function abbrNum(num, decPlaces = 2) {
  // 2 decimal places => 100, 3 => 1000, etc
  // num = fixed2(num) // 小数大于2位的只展示2位
  decPlaces = Math.pow(10, decPlaces);
  // Enumerate number abbreviations
  const abbrev = ['K', 'M', 'B', 'T'];
  // Go through the array backwards, so we do the largest first
  for (let i = abbrev.length - 1; i >= 0; i--) {
    // Convert array index to "1000", "1000000", etc
    const size = Math.pow(10, (i + 1) * 3);
    // If the number is bigger or equal do the abbreviation
    if (size <= num) {
      // Here, we multiply by decPlaces, round, and then divide by decPlaces.
      // This gives us nice rounding to a particular decimal place.
      num = Math.round(num * decPlaces / size) / decPlaces;
      // Handle special case where we round up to the next abbreviation
      if ((num === 1000) && (i < abbrev.length - 1)) {
        num = 1;
        i++;
      }
      // Add the letter for the abbreviation
      num += abbrev[i];
      // We are done... stop
      break;
    }
  }

  return num;
}

function fixed2(num: Number) {
  let numStr = Number.prototype.toString.call(num)
  const pinter = numStr.indexOf('.')
  if (pinter >= 0 && numStr.length - pinter > 3) {
    return parseFloat(num.toFixed(2))
  } else {
    return num
  }
}

/**
 * Deep clones the given AbstractControl, preserving values, validators, async validators, and disabled status.
 * @param control AbstractControl
 * @returns AbstractControl
 */
export function cloneAbstractControl<T extends AbstractControl>(control: T): T {
  let newControl: T;

  if (control instanceof FormGroup) {
    const formGroup = new FormGroup({}, control.validator, control.asyncValidator);
    const controls = control.controls;

    Object.keys(controls).forEach(key => {
      formGroup.addControl(key, cloneAbstractControl(controls[key]));
    });

    newControl = formGroup as any;
  } else if (control instanceof FormArray) {
    const formArray = new FormArray([], control.validator, control.asyncValidator);

    control.controls.forEach(formControl => formArray.push(cloneAbstractControl(formControl)));

    newControl = formArray as any;
  } else if (control instanceof FormControl) {
    newControl = new FormControl(control.value, control.validator, control.asyncValidator) as any;
  } else {
    throw new Error('Error: unexpected control value');
  }

  if (control.disabled) {
    newControl.disable({emitEvent: false});
  }
  return newControl;
}

/** 将相对时间转换成时间戳 */
export function relativeTime2Timestamp(str,timezone?:string) {
  if (!isBlank(str)) {
    if (str === getRelativeTimeReg().date_now) {
      return momentTz.tz(timezone).valueOf();
    } else if (str === getRelativeTimeReg().date_today) {
      // return new Date(new Date().setHours(0, 0, 0, 0)).getTime();
      return momentTz.tz(timezone).startOf('day').valueOf()
    } else if (str === getRelativeTimeReg().date_yesterday) {
      // return new Date(new Date().setHours(0, 0, 0, 0)).getTime() - 24 * 60 * 60 * 1000;
      return momentTz.tz(timezone).subtract(1, 'day').startOf('day').valueOf();
    } else if (!isBlank(str.match(getRelativeTimeReg().date_reg))) {
      return (createDateInstance(str,timezone)) as number;
    } else if (!isBlank(str.match(getRelativeTimeReg().precise_aligned_reg))) {
      const result = str.match(getRelativeTimeReg().precise_aligned_reg);
      result[2] = result[2].replace(result[2][0], result[2][0].toUpperCase());
      // return moment().subtract(result[1], result[2]).valueOf();
      return momentTz.tz(timezone).subtract(result[1], result[2]).valueOf();
    } else if (!isBlank(str.match(getRelativeTimeReg().start_of_day_aligned_reg))) {
      const result = str.match(getRelativeTimeReg().start_of_day_aligned_reg);
      result[1] = isBlank(result[1]) ? 1 : result[1];
      result[2] = result[2].replace(result[2][0], result[2][0].toUpperCase());
      switch (result[2]) {
        case timeEnum.second:
          return momentTz.tz(timezone).startOf('second').subtract(result[1], result[2]).valueOf();
        case timeEnum.minute:
          return momentTz.tz(timezone).startOf('minute').subtract(result[1], result[2]).valueOf();
        case timeEnum.hour:
          return momentTz.tz(timezone).startOf('hour').subtract(result[1], result[2]).valueOf();
        case timeEnum.day:
        case timeEnum.week:
        case timeEnum.month:
        case timeEnum.year:
          return momentTz.tz(timezone).startOf('day').subtract(result[1], result[2]).valueOf();
      }
    } else {
      return momentTz.tz(str,timezone).valueOf();
    }
  }
  return 0;
}

/** 时间戳转换成时间 */
export function timestamp2Date(timestamp: number, format: string) {
  return datePipe.transform(timestamp, format);
}

export function isNumberType(type: string | TableField['data_type']): boolean {
  return ["short", "int", "long", "float", "double"].includes(type)
}

function addWan(integer: number, num: number, mutiple: number, decimalDigit: number) {
  const digit = getDigit(integer);
  if (digit > 3) {
    let remainder = digit % 8;
    if (remainder >= 5) {
      remainder = 4;
    }
    return Math.round(num / Math.pow(10, remainder + mutiple - decimalDigit)) / Math.pow(10, decimalDigit) + '万';
  } else {
    return String(Math.round(num / Math.pow(10, mutiple - decimalDigit)) / Math.pow(10, decimalDigit));
  }
}

export function addChineseUnit(num: number, decimalDigit = 2) {
  const integer = Math.floor(num);
  const digit = getDigit(integer);
  const unit = [];
  if (digit > 3) {
    const multiple = Math.floor(digit / 8);
    if (multiple >= 1) {
      const tmp = Math.round(integer / Math.pow(10, 8 * multiple));
      unit.push(addWan(tmp, num, 8 * multiple, decimalDigit));
      for (let i = 0; i < multiple; i++) {
        unit.push('亿');
      }
      return unit.join('');
    } else {
      return addWan(integer, num, 0, decimalDigit);
    }
  } else {
    return formatNumber(num);
  }
}

/**
 * 将数字转换为123,456,789.55格式，非数字不做处理返回
 * */
export function formatNumber(num): string {
  if (typeof num === "number") {
    return Math.abs(num) > 0.01 ? fixedFn2.format(num) : fixedFn4.format(num);
  } else {
    return num
  }
}

export const formatDotNumber: (value: number | string) => string = ((numberFormatter) => {
  return (num): string => {
    if (typeof num === "number") {
      return numberFormatter.format(num)
    } else {
      return num
    }
  }
})(new Intl.NumberFormat(undefined, {maximumFractionDigits: 6}))

export function formatNumberFixed(digits: number = 2) {
  return new Intl.NumberFormat(undefined, {maximumFractionDigits: digits})
}

const fixedFn2 = formatNumberFixed(2);
const fixedFn4 = formatNumberFixed(4)

export function createNumberFormatter(numberDiff = 1, split = 20): (v: number) => string {
  const num = Math.abs(numberDiff / split);
  if (isNaN(num) || num >= 1) {
    return fixedFn2.format;
  } else {
    const str = String(num).split('.')[1] || '';
    return formatNumberFixed(str.search(/[1-9]/) + 1).format;
  }
}


export function fixTimeField(timeField: TimeField, timezone?: string) {
  if (!isAbsoluteTime(timeField.desc)) {
    timeField.time = relativeTime2Timestamp(timeField.desc, timezone)
  }
  if (timeField.originalDesc) {
    timeField.desc = timeField.originalDesc;
  }
}

export function timeOverrideToTimeField(time: TimeOverride,timezone?:string): { start: TimeField, end: TimeField } {
  const {start, end} = getAbsoluteMoment(time,new Date(),timezone)
  const startDesc = toRelativeTimeString(time.start_offset, time.start_time_window);
  const endDesc = toRelativeTimeString(time.end_offset, time.end_time_window);
  const isUTC8 = timezone === 'Asia/Shanghai'
  return {
    start: {
      time: startDesc ? relativeTime2Timestamp(startDesc,timezone) : start.valueOf(),
      timezone,
      desc:  startDesc || (isUTC8 ?  start.format('YYYY-MM-DD HH:mm:ss') : momentTz.tz(start,timezone).format('YYYY-MM-DD HH:mm:ss'))
    },
    end: {
      time: endDesc ? relativeTime2Timestamp(endDesc,timezone) : end.valueOf(),
      timezone,
      desc: endDesc || (isUTC8 ?  end.format('YYYY-MM-DD HH:mm:ss') : momentTz.tz(end,timezone).format('YYYY-MM-DD HH:mm:ss'))
    }
  }
}

export function toRelativeTimeString(offset: number, timeWindow: TimeOverrideUnit, timeOf?: TimeOverrideUnit) {
  if (!timeWindow) return ''
  // if (!timeOf || timeOf === 'hour') {
  //   return !offset ? 'now' : `${-offset} ${timeWindow} ago`
  // } else {
    return !offset ?( timeWindow === 'minute' ? 'now' : 'today' ): `last ${-offset} ${timeWindow}`
  // }
}
