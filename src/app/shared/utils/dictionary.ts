import {Func, TableField, ValueOf} from "../../interface/base";

interface FilterOperator {
  alias: string;
  name: string;
}


export function getTimeWindow(filter?: string[]) {
  const dict = {
    auto: [],
    Seconds: Array.apply(null, Array(59)).map((v, i) => {
      return i + 1;
    }),
    Minutes: Array.apply(null, Array(59)).map((v, i) => {
      return i + 1;
    }),
    Hours: Array.apply(null, Array(23)).map((v, i) => {
      return i + 1;
    }),
    Days: Array.apply(null, Array(31)).map((v, i) => {
      return i + 1;
    }),
    Weeks: Array.apply(null, Array(52)).map((v, i) => {
      return i + 1;
    }),
    Months: Array.apply(null, Array(12)).map((v, i) => {
      return i + 1;
    }),
    off: []
  };
  if (!isBlank(filter)) {
    filter.map(x => {
      delete dict[x];
    });
  }
  return dict;
}

export function getResolution() {
  const dict = {
    auto: [],
    Minutes: Array.apply(null, Array(59)).map((v, i) => {
      return i + 1;
    }),
    Hours: Array.apply(null, Array(23)).map((v, i) => {
      return i + 1;
    }),
    Days: Array.apply(null, Array(31)).map((v, i) => {
      return i + 1;
    }),
    Weeks: Array.apply(null, Array(52)).map((v, i) => {
      return i + 1;
    }),
    Months: Array.apply(null, Array(12)).map((v, i) => {
      return i + 1;
    })
  };
  return dict;
}

export function getTimeZh() {
  return {
    Second: '秒',
    Seconds: '秒',
    Minute: '分钟',
    Minutes: '分钟',
    Hour: '小时',
    Hours: '小时',
    Day: '天',
    Days: '天',
    Week: '周',
    Weeks: '周',
    Month: '月',
    Months: '月',
  }
}

export function getTimeDict() {
  const dict = {
    Second: 1,
    Seconds: 1,
    Minute: 60,
    Minutes: 60,
    Hour: 60 * 60,
    Hours: 60 * 60,
    Day: 24 * 60 * 60,
    Days: 24 * 60 * 60,
    Week: 7 * 24 * 60 * 60,
    Weeks: 7 * 24 * 60 * 60,
    Month: 30 * 24 * 60 * 60,
    Months: 30 * 24 * 60 * 60
  };
  Object.keys(dict).map(x => {
    dict[x] = dict[x] * 1000;
  });
  return dict;
}

export function getMeasureFunc(usePercentile?: boolean) {
  const dict = getMeasureFuncDict(usePercentile);

  let result: TableField[] = [];
  Object.keys(dict).forEach(k => {
    const item: TableField = { alias: k, name: dict[k], type: "func" };
    result = [...result, item];
  });
  return result;
}

export function getMeasureFuncDict(usePercentile?: boolean) {
  const dict = {
    "Count Events": "count",
    "Count Unique": "count_distinct",
    Activity: "count_distinct",
    Sum: "sum",
    Percentile: "percentile",
    Average: "avg",
    Maximum: "max",
    Minimum: "min"
  };

  if (!usePercentile) {
    delete dict.Percentile;
  }
  return dict;
}

export function getFilterOperatorDict() {
  const dict = {
    "=": "eq",
    ">": "gt",
    "<": "lt",
    ">=": "gteq",
    "<=": "lteq",
    "!=": "ne",
    in: "in",
    "not in": "not_in",
    "start with": "start_with",
    "end with": "end_with",
    contains: "contains",
    "not contain":'not contain',
    "rlike":"rlike",
    "set contains": "set_contains",
    "set excludes": "set_excludes",
    "in cohort": "in_cohort",
    "not in cohort": "not_in_cohort",
    "in crowd": "in_crowd",
    "not in crowd": "not_in_crowd"
  };
  return dict;
}

export function getLogicalFilterOperators() {
  return {
    'and': '且',
    'or': '或'
  }
}

export function isOnlyOneValueOperator(operator, forSymbol: boolean = false) {
  const OpDict = getFilterOperatorDict();
  return onlyOneValueOperators
    .map(i => {
      if (forSymbol) {
        return i;
      }
      return OpDict[i];
    })
    .includes(operator);
}

export const onlyOneValueOperators = [
  "=",
  "!=",
  ">",
  ">=",
  "<",
  "<=",
  "start with",
  "end with",
  "contains",
  "rlike"
];

export function getFilterOperator() {
  const dict = getFilterOperatorDict();
  let result: FilterOperator[] = [];
  Object.keys(dict).forEach(k => {
    const item: FilterOperator = { alias: k, name: dict[k] };
    result = [...result, item];
  });
  return result;
}

export function getOperatorTipMessage(k) {
  const tipTexts = {
    '=': '等于，该操作符只允许选择一个值',
    '!=': '不等于，该操作符只允许选择一个值',
    '>' : '大于，该操作符只允许选择一个值',
    '>=': ' 大于或等于，该操作符只允许选择一个值',
    '<': ' 小于，该操作符只允许选择一个值',
    '<=': ' 小于或等于，该操作符只允许选择一个值',
    'in': '是其中之一（等于其中的一个或多个）',
    'not in': '不属于（不等于）其中任何一个',
    'start with': '（字符串）以…开头，该操作符只允许选择一个值',
    'end with': '（字符串）以…结尾，该操作符只允许选择一个值',
    'contains': '（字符串）包含，该操作符只允许选择一个值',
    'not contain':'（字段串）不包含，填写多个值时表示「且」不包含',
    'rlike':'（字符串）正则匹配，允许使用^$.?+*(){}[]等通配符',
    'set contains': '（集合字段）包含其中之一',
    'set excludes': '（集合字段）不包含其中任何一个',
    'in crowd': '（用户ID）属于其中一个或多个画像人群',
    'not in crowd': '（用户ID）不属于其中任何一个画像人群',
    'in cohort': '（用户ID）属于其中一个或多个人群',
    'not in cohort': '（用户ID）不属于其中任何一个人群',
  }
  return tipTexts[k] || tipTexts[getFilterOperatorDict()[k]] || ''
}

export function getFieldTypeOperatorDict() {
  const operatorDict = getFilterOperatorDict();
  const fieldTypeDict = {
    string: ["=", "!=", "in", "not in", "start with", "end with", "contains","not contain","rlike"],
    array: ["set contains", "set excludes"],
    set: ["set contains", "set excludes"],
    boolean: ["=", "!=", "in", "not in"],
    byte: ["=", "!=", ">", "<", ">=", "<=", "in", "not in"], // 数值类型
    short: ["=", "!=", ">", "<", ">=", "<=", "in", "not in"], // 数值类型
    int: ["=", "!=", ">", "<", ">=", "<=", "in", "not in"], // 数值类型
    long: ["=", "!=", ">", "<", ">=", "<=", "in", "not in"], // 数值类型
    timestamp: ["=", "!=", ">", "<", ">=", "<=", "in", "not in"], // 数值类型
    float: ["=", "!=", ">", "<", ">=", "<=", "in", "not in"], // 数值类型
    double: ["=", "!=", ">", "<", ">=", "<=", "in", "not in"], // 数值类型
    all: [
      "=",
      "!=",
      "in",
      "not in",
      "start with",
      "end with",
      "contains",
      "not contain",
      "rlike",
      "=",
      "!=",
      ">",
      "<",
      ">=",
      "<=",
      "set contains",
      "set excludes"
    ]
  };

  const res: {[k: string]: FilterOperator[]} = {}
  Object.keys(fieldTypeDict).forEach(k => {
    res[k] = fieldTypeDict[k].map(x => {
      const operator: FilterOperator = { alias: x, name: operatorDict[x] };
      return operator;
    });
  });
  return res;
}

export function getDimensionType(x: string) {
  switch (x) {
    case "original_column":
    case "derived_column":
    case "lookup_column":
      return "";
    case "per_actor_metric":
    case "per_actor_metric_prev2t":
    case "per_actor_metric_prev":
    case "per_actor_metric_curr":
    case "per_actor_metric_next":
      return "metric";
    case "custom_metric":
    case "ratio_metric":
      return "measure";
    case "composite_metric":
      return "compound";
    case "current_state":
    case "terminal_state":
    case "user_max_terminal_state":
    case "time_avg_between_steps":
    case "time_between_steps":
    case "duration_between_steps":
      return "funnel";
    case "cohort":
      return "cohort";
    case "predefine_filter":
      return "predefine_filter";
    default:
      return x;
  }
}

export function isWindowMetric(type: string): boolean {
  return [
    "per_actor_metric_prev2t",
    "per_actor_metric_prev",
    "per_actor_metric_curr",
    "per_actor_metric_next"
  ].includes(type);
}

export function createWindowMetric(name: string) {
  return ["_prev2t", "_prev", "_curr", "_next"].map(i => ({ alias: name + i }));
}

export function getUrlPrefix() {
  return location.origin;
}

export function getCompareModalTitle() {
  return 'Please input a custom query offset time.<br> \
    Offset may be relative ("7 days before"), absolute ("2019-01-01 12:00:00"), \
    or a specific millisecond offset time.<br> \
    In all cases the time must represent a time before the query start time.';
}

export function generateCascader(dict: any, nameMap?: Record<any, any>) {
  let result: any[] = [];
  Object.keys(dict).forEach(k => {
    const item = { value: k, label: nameMap ? nameMap[k] : k };
    if (dict[k].length > 0) {
      item["children"] = dict[k].map(transform);
    } else {
      item["isLeaf"] = true;
    }
    result = [...result, item];
  });
  return result;
}

export function transform(x) {
  return { value: x, label: x, isLeaf: true };
}

export function getRelativeTimeReg() {
  return {
    date_reg: /^(\d{1,4})(-|\/)(\d{1,2})\2(\d{1,2}) (\d{1,2}):(\d{1,2}):(\d{1,2})$/,
    precise_aligned_reg: /^(-?\d{1,3}) (year|month|week|day|hour|minute|second)(s?) (before|ago)$/,
    start_of_day_aligned_reg: /^last\s?(-?\d*) (year|month|week|day|hour|minute|second)(s?)$/,
    date_now: "now", // precise
    date_today: "today", // start
    date_yesterday: "yesterday" // start
  };
}

export function isAbsoluteTime(timeDesc: string) {
  return timeDesc && !isBlank(timeDesc.match(getRelativeTimeReg().date_reg))
}

export function isBlank(x: any) {
  if (
    x === null ||
    x === "" ||
    x === false ||
    x === undefined ||
    x.length === 0
  ) {
    return true;
  }
  return false;
}

export function isRealColumn(type: string): boolean {
  return ['original_column', 'derived_column', 'lookup_column'].includes(type)
}


export function swapEnumKV<T extends Record<string, string>>(v: T): Record<ValueOf<T>, keyof T> {
  return Object.keys(v).reduce((res, k) => {
    res[v[k]] = k;
    return res;
  }, {}) as Record<ValueOf<T>, keyof T>
}

export function fixImgUrl(v: string) {
  return v?.replace(/^https:\/\/img\.momocdn\.com/, '/_img')
}

export function isNotOperator(value: any) {
  return ['lt', 'lteq', 'ne', 'not_in', 'end_with', 'set_excludes', 'not_in_cohort', 'not_in_crowd'].includes(value)
}
