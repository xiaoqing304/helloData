import {ConnectedPosition} from "@angular/cdk/overlay";
import {TimeOverride, TimeOverrideUnit} from "../../interface/cohort";
import * as moment from "moment";
import {dateMoment} from "../tt-chart/chart/utils";
import momentTz from 'moment-timezone';

export enum TimeOverrideType {
  Absolute,
  Relative
}

export const getButtonList = () => [
  {
    name: '今日',
    width: 70,
    type: TimeOverrideType.Absolute,
    value: {
      start: moment().startOf('day').valueOf(),
      end: moment().endOf('day').valueOf() + 1
    }
  },
  {
    name: '昨日',
    width: 70,
    type: TimeOverrideType.Absolute,
    value: {
      start: moment().subtract(1, 'day').startOf('day').valueOf(),
      end: moment().startOf('day').valueOf()
    }
  },
  {
    name: '本周',
    width: 70,
    type: TimeOverrideType.Absolute,
    value: {
      start: moment().startOf('week').valueOf(),
      end: moment().endOf('week').valueOf() + 1
    }
  },
  {
    name: '上周',
    width: 70,
    type: TimeOverrideType.Absolute,
    value: {
      start: moment().subtract(1, 'week').startOf('week').valueOf(),
      end: moment().startOf('week').valueOf()
    }
  },
  {
    name: '当日',
    width: 70,
    type: TimeOverrideType.Relative,
    value: {
      start_time_window: 'day',
      start_offset: 0,
      end_time_window: 'minute',
      end_offset: 0
    }
  },
  {
    name: '前1日',
    width: 70,
    type: TimeOverrideType.Relative,
    value: {
      start_time_window: 'day',
      start_offset: -1,
      end_time_window: 'day',
      end_offset: 0
    }
  },
  {
    name: '过去3天',
    width: 70,
    type: TimeOverrideType.Relative,
    value: {
      start_time_window: 'day',
      start_offset: -3,
      end_time_window: 'day',
      end_offset: 0
    }
  },
  {
    name: '过去7天',
    width: 70,
    type: TimeOverrideType.Relative,
    value: {
      start_time_window: 'day',
      start_offset: -7,
      end_time_window: 'day',
      end_offset: 0
    }
  }
]

export const defaultPosition: ConnectedPosition[] = [
  {
    originX: 'start',
    originY: 'bottom',
    overlayX: 'start',
    overlayY: 'top'
  },
  {
    originX: 'start',
    originY: 'top',
    overlayX: 'start',
    overlayY: 'bottom'
  },
  {
    originX: 'end',
    originY: 'top',
    overlayX: 'end',
    overlayY: 'bottom'
  },
  {
    originX: 'end',
    originY: 'bottom',
    overlayX: 'end',
    overlayY: 'top'
  }
]

export function isEqualTimeOverride(a: TimeOverride, b: TimeOverride):boolean {
  return a && b && (
    (a.start && a.end === b.start && a.end === b.end) ||
    (
      a.start_time_window && a.end_time_window &&
      a.start_offset === b.start_offset && a.start_time_window === b.start_time_window &&
      a.end_offset === b.end_offset && a.end_time_window === b.end_time_window
    )
  )
}

export function isValidRelativeTimeOverride(time: TimeOverride) {
  if (time.end_time_window && time.start_time_window) {
    return time.start_offset * getUnit(time.start_time_window) < time.end_offset * getUnit(time.end_time_window)
  } else {
    return time.start && time.end && time.start < time.end
  }
}

function getUnit(t: TimeOverrideUnit) {
  switch (t) {
    case "minute":
      return 1
    case "hour":
      return  60
    case "day":
      return  24 * 60
    case "week":
      return 24 * 60 * 7
  }
}

export function getAbsoluteMoment(time: TimeOverride, baseTime: Date = new Date(),timezone?:string): { start: moment.Moment, end: moment.Moment } {
  const {start, end, start_offset, end_offset, start_time_window, end_time_window, startOf, endOf} = time;
  const localTimeZone = momentTz.tz.guess(); // 获取本地时区名称
  const sourceMomentStart = momentTz.tz(start,localTimeZone).format('YYYY-MM-DD HH:mm:ss');
  const sourceMomentEnd = momentTz.tz(end,localTimeZone).format('YYYY-MM-DD HH:mm:ss');
  const targetTimestampStart = momentTz.tz(sourceMomentStart,'YYYY-MM-DD HH:mm:ss',timezone)
  const targetTimestampEnd = momentTz.tz(sourceMomentEnd,'YYYY-MM-DD HH:mm:ss',timezone)
  return {
    start: start_time_window ? changeMoment(baseTime, start_offset, start_time_window, startOf,timezone) : targetTimestampStart,
    end: end_time_window ? changeMoment(baseTime, end_offset, end_time_window, endOf,timezone) : targetTimestampEnd,
  };
}

export function getTimeOverrideDiff(time: TimeOverride): number {
  const {start, end} =  getAbsoluteMoment(time);
  return end.diff(start);
}

export function isValidTimeOverride(time: TimeOverride): boolean {
  if (!time) {
    return false;
  }
  const {start, end, start_time_window, end_time_window} = time;
  if (start_time_window || end_time_window) {
    return isValidRelativeTimeOverride(time)
  } else {
    return !!(start && end);
  }
}

export function isRelativeTimeOverride(time: TimeOverride) {
  return time && (
    (time.start_time_window && isFinite(time.start_offset))
    || (time.end_time_window && isFinite(time.end_offset))
  );
}

export function changeMoment(
  baseTime: Date, offset: number, timeWindow: TimeOverrideUnit, startOf?: TimeOverrideUnit,timezone?:string, endOf?: TimeOverrideUnit,
): moment.Moment {
  const m = momentTz.tz(baseTime,timezone).add(offset || 0, timeWindow);
  if (startOf) {
    return m.startOf(startOf);
  }
  if (endOf) {
    return m.endOf(endOf);
  }
  return m;
}

