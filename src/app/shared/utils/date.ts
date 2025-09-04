/** 日期格式 yyyy-MM-dd */

import { formatDate } from '@angular/common';
import { environment } from 'src/environments/environment.hmr';
import * as moment from "moment";
import {formatNumber} from "./unit";
import momentTz from 'moment-timezone';

const unit = 1000 * 60 * 60 * 24;
/** 当天时间毫秒数 */
const now =  Date.now();
/** 今天周几 0-6 */
const yesterday = environment.production ? new Date().getDay() : new Date('2019-05-14').getDay();

/** 昨天, 本自然周结束天 */
export const d1 = formatDate(now - unit * 1, 'yyyy-MM-dd', 'en-US');
/** 前天 */
export const d2 = formatDate(now - unit * 2, 'yyyy-MM-dd', 'en-US');
/** 上周本天 */
export const d7 = formatDate(now - unit * 7, 'yyyy-MM-dd', 'en-US');
/** 上周前一天 */
export const d8 = formatDate(now - unit * 8, 'yyyy-MM-dd', 'en-US');
/** 上上周本天 */
export const d14 = formatDate(now - unit * 14, 'yyyy-MM-dd', 'en-US');
/** 本自然周起始天 */
export const w1 = formatDate(now - unit * (yesterday + 1), 'yyyy-MM-dd', 'en-US');
/** 上自然周起始天 */
export const w8 = formatDate(now - unit * (yesterday + 8), 'yyyy-MM-dd', 'en-US');
/** 上自然周结束天 */
export const w2 = formatDate(now - unit * (yesterday + 2), 'yyyy-MM-dd', 'en-US');
/** 30天前 */
export const d30 = formatDate(now - unit * 30, 'yyyy-MM-dd', 'en-US');

/** 处理IOS 不支持[2019-01-01 00:00:00]格式 兼容问题 */
export function createDateInstance(date: any,timezone?:string){
  if (timezone) {
    const timeStr = (typeof date === 'string' ? date.replace(/-/g, '/') : date ) as string
    return momentTz.tz(timeStr,'YYYY-MM-DD HH:mm:ss',timezone).valueOf()
    
  } else {
    return new Date(typeof date === 'string' ? date.replace(/-/g, '/') : date);
  }
}   
   

export function timeInterval2String(time: number) {
  return moment(Date.now() + time).fromNow()
}

/**
 * 逻辑与 https://gitlab.p1staff.com/big-data/thor/blob/master/thor-web/src/main/java/com/tantan/thor/web/service/TimeRangeService.java#L101
 * getAutoPeriod 保持一致
 * */
export function getAutoTimeWindow(startStamp: number, endStamp: number): number {
  const sec = 1000;
  const min = 60 * sec;
  const hour = 60 * min;
  const day = 24 * hour;
  const diff = Math.abs(endStamp - startStamp);
  if (diff >= 3 * day) {
    return day;
  } else if (diff >= 4 * hour) {
    return hour;
  } else if (diff >= 30 * min) {
    return 5 * min;
  } else if (diff >= 10 * min) {
    return min;
  } else {
    return 30 * sec;
  }
}

export function durationTimeArray(duration: number) {
  const sec = 1000;
  const min = 60 * sec;
  const hour = 60 * min;
  const h = duration / hour | 0;
  const m = (duration - h * hour) / min | 0;
  const s = formatNumber((duration - h * hour - m * min ) / sec);
  return [h, m, s]
}


export function getDurationStr(duration: number, localUnitStr: string[] = ['小时', '分钟', '秒']) {
  return durationTimeArray(duration).reduce((res, val, i) =>
    res + (val ? val + localUnitStr[i] : ''), '');
}

export function getDateUnitName(unit: moment.unitOfTime.Diff) {
  const normalUnit = moment.normalizeUnits(unit);
  switch (normalUnit) {
    case 'year':
      return '年';
    case 'month':
      return '月';
    case 'week':
      return '周';
    case 'day':
      return '天';
    case 'hour':
      return '小时';
    case 'minute':
      return '分钟';
    case 'second':
      return '秒';
    case 'millisecond':
      return '毫秒';
    case 'quarter':
      return '季度';
    default:
      return '天';
  }
}

export function timeCompareDescToZh(timeDesc: string) {
  const [offset, unit, direct] = timeDesc?.split(' ') || []
  if (isFinite(+offset) && direct === 'before') {
    return offset + getDateUnitName(unit as moment.unitOfTime.Diff) + '前'
  } else {
    return timeDesc;
  }
}
