import {FormArray, FormBuilder, FormControl, FormGroup, Validators} from '@angular/forms';
import {isBlank, isNumberType, relativeTime2Timestamp, timestamp2Date} from './unit';
import {getDimensionType, getRelativeTimeReg, getTimeDict} from "./dictionary";
import * as moment from "moment";
import {Observable} from "rxjs";
import {
  Dataset,
  Filter,
  FilterGroup,
  FilterOperator,
  FilterType,
  Func,
  TableField,
  TimeField,
  ValidErrors
} from "../../interface/base";
import {DistributionParam} from "../../interface/query";
import {isValidNumber} from "./generator";
import {environment} from "../../../environments/environment";

export function invalidTableField(value: any) {
  return !value || !value.type || !value.alias || value.identifier === null || value.identifier === undefined;
}

export function measureDimsRequired(control: FormControl) {
  const func = control?.parent?.get('func')?.value
  if (func?.type === 'func' && func.name !== 'count' && control.dirty && invalidTableField(control.value)) {
    return {required: true}
  } else {
    return null
  }
}

export function aggregatorDimValidator(control: FormControl) {
  const func = control?.parent?.get('func');
  if (func && func.value && func.value !== Func.Count && control.dirty && !control.value) {
    return {required: true}
  }
  return null
}

export function measureFormValidator(control: FormGroup): ValidErrors {
  const func = control.get('func')
  const dim = control.get('dim')
  const errors: ValidErrors = {}
  if (func.dirty && !func.value) errors.funcRequired = true
  if (
    func.value!==null && func.value.type==='func'
    && func.value.name!=='count' && dim.dirty && !dim.value) {
    errors.dimRequired = true
  }
  return  errors
}

export function filterFormValidator (control: FormGroup): ValidErrors {
  const dim = control.get('dim')
  const operator = control.get('operator')
  const values = control.get('values')
  const errors: ValidErrors = {}
  if (dim.value?.type === 'predefine_filter') {
    return null;
  }
  if (dim.value && operator.dirty && !operator.value) {
    errors.operatorRequired = true
  }
  if (dim.value && values.dirty && (!values.value || !values.value.length)) {
    errors.valuesRequired = true
  }
  return Object.keys(errors).length ? errors : null
}

export function checkAllForm(formGroup: FormGroup, errors: any[] = []): any[] {
  formGroup.markAsDirty()
  formGroup.updateValueAndValidity()
  if (formGroup.errors) {
    const key = formGroup.parent && Object.keys(formGroup.parent.controls).find(key => formGroup.parent.controls[key] === formGroup)
    errors.push({key, errors: formGroup.errors, value: formGroup.value})
  }
  for (let key in formGroup.controls) {
    const control = formGroup.controls[key]
    if (
      control instanceof FormControl ||
      control instanceof FormGroup ||
      control instanceof FormArray
    ) {
      if (key === 'table' || key === 'view') continue
      checkAllForm(<FormGroup>control, errors);
    }
  }
  return errors;
}

export const drillStateCrossValidator = (group: FormGroup): ValidErrors => {
  try {
    const tableInfo = group.get('table_info')
    const start = group.get('start')
    const end = group.get('end')
    const view = group.parent ? group.parent.get('view').value : '';
    const rangeThreshold = view === 'time_line' ? Infinity : 3 * 30 * 24 * 3600 * 1000;
    const errors: ValidErrors = {}
    if (start.value && end.value) {
      const startTime = relativeTime2Timestamp(start.value.desc);
      const endTime = relativeTime2Timestamp(end.value.desc);
      const dateError = dateRangeValidator(startTime, endTime, tableInfo.value, rangeThreshold);
      if (view?.includes('retention')) {
        if (endTime - startTime < (
          group.get('retention_param.end_action_time_window')?.value !== 'day' ? 3600 * 1000 : 3600 * 24 * 1000
        )) {
          errors.retentionTimeError = errors.timeRangeError = true
        }
      }
      if (dateError) {
        Object.assign(errors, dateError);
      }
    }
    const timeCompare = group.get('time_compare')
    if (group.get('show_time_compare').value && timeCompare.dirty && (!timeCompare.value || !timeCompare.value.time)) {
      errors.timeCompareRequired = true
    }
    return  errors
  } catch (e) {
    console.error(e)
    return null
  }
}

export function dateRangeValidator (startTime: number, endTime: number, table: Dataset, rangeThreshold: number = 3 * 30 * 24 * 3600 * 1000) {
  if (startTime && endTime) {
    const errors: ValidErrors = {}
    // 开始时间必须小于结束时间
    if (startTime >= endTime) {
      errors.timeRangeError = errors.invalidTimeRange = true
    }
    // 非Time类型只能查询90天内数据
    if (endTime - startTime > rangeThreshold) {
      errors.timeRangeError = errors.outOfTimeRange = true
    }
    // OMI数据源不能查询当天数据
    if (table.id === 8 &&
      endTime > moment().startOf('day').valueOf()) {
      errors.timeRangeError = errors.outOfOMITimeRange = true
    }
    const tableExt = table && JSON.parse(table.ext_info || null)
    const tableStartTs = tableExt && moment(tableExt.start_time).valueOf();
    const tableEndTs = tableExt && tableExt.end_time ? moment(tableExt.end_time).valueOf() : null;
    // 超出数据源有效时间范围
    if (tableExt && (
      startTime > Date.now() - tableExt.delay_time ||
      startTime < tableStartTs ||
      tableEndTs && endTime > tableEndTs
    )) {
      errors.timeRangeError = errors.outOfDataSourceTimeRange = true
    }
    if ((table.id === 2 || table.id === 3) && tableExt && tableEndTs && endTime > tableEndTs) {
      errors.timeRangeError = errors.needUseFusion = true
    }
    return errors
  }
}

export const timeValidator = (control: FormControl) => {
  const inputValue = (control.value as TimeField)?.desc || '';
  if (!isBlank(inputValue.trim())) {
    if (inputValue === getRelativeTimeReg().date_now ||
      inputValue === getRelativeTimeReg().date_today ||
      inputValue === getRelativeTimeReg().date_yesterday ||
      moment(inputValue).isValid() ||
      !isBlank(inputValue.match(getRelativeTimeReg().precise_aligned_reg)) ||
      !isBlank(inputValue.match(getRelativeTimeReg().start_of_day_aligned_reg))) {
      return null
    } else {
      return  { error: true, duplicated: true }
    }
  } else {
    return  { error: true, duplicated: true }
  }
};

export function addMeasureForm(fb: FormBuilder, x: FormArray, measureFunc: TableField[]) {
    x.push(fb.group({
        func: [measureFunc[0], Validators.required],
        dim: [null, measureDimsRequired],
        aggregator_title: [null],
    }));
}

export function addFilterGroupForm(fb: FormBuilder, x: FormArray, name: {}, notRequired?: boolean) {
  const childFiltersArray = fb.array([])
  addFilterForm(fb, childFiltersArray, notRequired)
  const formGroup = createFilterGroup(fb, name, childFiltersArray)
  x.push(formGroup);
}

export function createFilterGroup(fb: FormBuilder, name: object, childFilters: FormArray) {
  return fb.group({
    ...name,
    filter: fb.group({
      type: fb.control('logical'),
      operator: fb.control('and'),
      child_filters: childFilters,
    })
  })
}

export function createEmptyFilterGroup(fb: FormBuilder, name: string, setOne?: boolean) {
  const childFiltersArray = fb.array([])
  if (setOne) {
    addFilterForm(fb, childFiltersArray, true)
  }
  return createFilterGroup(fb, {name: [name]}, childFiltersArray);
}

export function patchFilterGroupForm(fb: FormBuilder, filterGroupArr: FormArray, groupArr: FilterGroup[], nameForm, notRequired?: boolean) {
  while (filterGroupArr.length !== groupArr.length) {
    if (filterGroupArr.length > groupArr.length) {
      filterGroupArr.removeAt(0)
    } else {
      const form = createFilterGroup(
        fb,
        nameForm,
        fb.array([])
      )
      filterGroupArr.push(form)
    }
  }
  groupArr.forEach((group, i) => {
    const childFilters = filterGroupArr.get(`${i}.filter.child_filters`) as FormArray
    const childFilterData = group.filter.child_filters
    patchFilterForm(fb, childFilters, childFilterData, notRequired)
  })
}

export function fixFilterFormGroup(fb: FormBuilder, formGroup: FormGroup, filterValue: Filter, notRequired?: boolean) {
  if (filterValue?.type === FilterType.Logical) {
    if (!(formGroup.get('child_filters') instanceof FormArray)) {
      formGroup.setControl('child_filters', fb.array([]))
    }
    patchFilterForm(fb, formGroup.get('child_filters') as FormArray, filterValue.child_filters, notRequired)
  } else {
    if (!formGroup.contains('dim')) formGroup.setControl('dim', fb.control(null))
    if (!formGroup.contains('values')) formGroup.setControl('values', fb.control([]));
    (formGroup.get('child_filters') as FormArray)?.clear();
  }
}

export function patchFilterForm(fb: FormBuilder, childFiltersForm: FormArray, childFilters: Filter[], notRequired?: boolean) {
  while (childFiltersForm.length != childFilters.length) {
    if (childFiltersForm.length > childFilters.length) {
      childFiltersForm.removeAt(0)
    } else {
      addFilterForm(fb, childFiltersForm, notRequired)
    }
  }
  childFilters.forEach((filter, i) => {
    if (filter.type === FilterType.Logical) {
      const children = fb.array([]);
      const form = childFiltersForm.controls[i] as FormGroup;
      form.setControl('child_filters', children);
      form.get('type').setValue(FilterType.Logical);
      children.setParent(form);
      patchFilterForm(fb, children, filter.child_filters || [], notRequired)
    }
  })
}

export function copyFilterGroupForm(fb: FormBuilder, formGroup: FormGroup, name: string, notRequired?: boolean): FormGroup {
  const values = formGroup.getRawValue();
  const childFilters = fb.array([]);
  patchFilterForm(fb, childFilters, values?.filter?.child_filters || []);
  const newFormGroup = createFilterGroup(fb, {name: fb.control(name)}, childFilters)
  setTimeout(() => {
    newFormGroup.patchValue({...JSON.parse(JSON.stringify(values)), name: name})
  })
  return newFormGroup
}

export function isNonEmptyFilterForm(filter: FormGroup): boolean {
  const value = filter?.getRawValue?.() as Filter;
  switch (value?.type) {
    case FilterType.Compare:
      return !!value.dim && !!value.operator && !!value.values?.length
    case FilterType.Logical:
      return !!value.child_filters?.length && (filter.get('child_filters') as FormArray).controls.some((i: FormGroup) => isNonEmptyFilterForm(i))
    case FilterType.Predefine:
      return !!value.dim
    default:
      return false
  }
}
// filter默认必需填全 不填可以删除
// notRequired说明：explore页面可以不填filter，需要至少保留一个，其他页面可以全删除。
export function addFilterForm(fb: FormBuilder, x: FormArray, notRequired?: boolean) {
  const filter = createFilterForm(fb, notRequired);
  x.push(filter);
  return filter;
}

export function createFilterForm(fb: FormBuilder, notRequired?: boolean) {
  const valuesValidator:[(control: FormControl) => ValidErrors] = [(control: FormControl) => {
    if (control?.parent?.value?.type === FilterType.Logical) {
      return null
    }
    return filterValuesValidator(filter, control)
  }]
  const customValid = (control: FormControl) => {
    const filterValue = control?.parent?.value;
    if (filterValue?.type === FilterType.Logical || filterValue?.dim?.type === 'predefine_filter') {
      return null
    }
    return dirtyRequired(control);
  }
  const dimValid = (control: FormControl) => {
    if (control?.parent?.value?.type === FilterType.Logical) {
      return null
    }
    return dirtyRequired(control);
  }
  if (!notRequired) valuesValidator.push(customValid)
  const filter = fb.group({
    type: ['compare'],
    dim: [null, !notRequired && dimValid],
    operator: [null, !notRequired && customValid],
    values: [[], valuesValidator],
  })
  if (notRequired) filter.setValidators(filterFormValidator)
  return filter
}

export function createLogicFilterGroup(fb: FormBuilder, addOne?: boolean, operator: FilterOperator = 'and') {
  return fb.group({
    type: [FilterType.Logical],
    operator: [operator || 'and'],
    child_filters: fb.array(addOne ? [createFilterForm(fb)] : [])
  })
}

export const filterValuesValidator = (filter: FormGroup, control: FormControl) => {
  if (filter && filter.get('dim').value && control.value) {
    if (
      (// 数字类型并且不是ActorKey 或者是Metric 时，Value不是数字或者*null*和*empty* => 验证失败
        isNumberType(filter.get('dim').value.data_type) && !filter.get('dim').value.actor_key
        || getDimensionType(filter.get('dim').value.field_type) === 'metric'
      ) && !control.value.every(i => (["*null*", "*empty*"].includes(i) || !isNaN(i)))
    ) {
      return {error: true, isNaN: true}
    }
    return validByDataType(control.value, filter.get('dim').value.data_type)
  }
  return null
}

export function validByDataType(values: (string | number)[], dataType: string) {
  switch (dataType) {
    case 'short':
      if (values.some(v => v !== '*null*' && !validShort(v))) {
        return {notShort: true}
      }
      break;
    case 'int':
      if (values.some(v => v !== '*null*' && !validInteger(v))) {
        return {notInt: true}
      }
      break;
    case 'long':
      if (values.some(v => v !== '*null*' && !validLong(v))) {
        return {notLong: true}
      }
      break;
    case 'float':
      if (values.some(v => v !== '*null*' && !validFloat(v))) {
        return {notFloat: true}
      }
      break;
    case 'double':
      if (values.some(v => v !== '*null*' && !validDouble(v))) {
        return {notDouble: true}
      }
      break;
  }
  return null;
}

export function validInteger(val: string | number) {
  // @ts-ignore
  if (isNaN(val) || val % 1) {
    return false;
  }
  val = Number(val)
  const n = Math.pow(2, 31)
  return val >= -n && val <= n - 1;
}

export function validShort(val: string | number) {
// @ts-ignore
  if (isNaN(val) || val % 1) {
    return false;
  }
  val = Number(val)
  const n = Math.pow(2, 15)
  return val >= -n && val <= n - 1;
}

export function validDouble(val: string | number) {
  if (isNaN(+val)) {
    return
  }
  val = Math.abs(Number(val));
  return val <= 1.7976931348623157e308
}

export function validFloat(val: string | number) {
  if (isNaN(+val)) {
    return
  }
  val = Math.abs(Number(val));
  return val <= 3.4028235e38
}

export function validLong(val: string | number) {
  try {
    // @ts-ignore
    if (isNaN(val) || val % 1) {
      return false;
    }
    if (typeof BigInt === 'function') {
      const bNum = BigInt(val)
      return bNum >= BigInt('-9223372036854775808') && bNum <= BigInt('9223372036854775807');
    } else {
      val = String(val);
      const bound = val.startsWith('-') ? '9223372036854775808' : '9223372036854775807';
      val = val.replace('-', '')
      if (val.length > 19) {
        return false
      }
      if (val.length < 19) {
        return true
      }
      let i = 0;
      while (i <= val.length) {
        if (val[i] > bound[i]) {
          return false
        }
        i++;
      }
      return true;
    }
  } catch (e) {
    return false
  }
}

export function dirtyRequired(control: FormControl): ValidErrors {
  if (control.dirty && isBlank(control.value)) {
    return {required: true}
  } else {
    return null
  }
}

export function asciiTransform(i: number) {
    return String.fromCharCode(i + 65);
}

export function transformRegStr(str) {
  return str.replace(/\$|\(|\)|\*|\+|\.|\[|\]|\?|\^|\{|\}|\||\\|\:/g, (r) => `\\${r}`)
}

export function matchStringFilterSort<T>(dataSource: T[], filterStr: string, itemFunc: (item: T) => string): T[] {
  if (!filterStr) {
    return dataSource;
  }
  const result = [], arr = [];
  outer:
    for (let i = 0; i < dataSource.length; i++) {
      const item = dataSource[i];
      let label =  itemFunc ? itemFunc(item) : String(item)
      const reg = new RegExp(transformRegStr(filterStr).replace(/\s+/g, '.*'), 'i')
      const match = label.match(reg)
      const idx = match ? match.index :  -1
      if (idx < 0) continue;
      const cur = {label, idx, matchL: label.length - filterStr.length}
      for (let j = 0; j < arr.length; j++) {
        const l = arr[j];
        if (idx < l.idx) {
          arr.splice(j, 0, cur)
          result.splice(j, 0, item)
          continue outer;
        }else if (idx === l.idx) {
          if (cur.matchL <= l.matchL) {
            arr.splice(j, 0, cur)
            result.splice(j, 0, item)
            continue outer;
          }
        }
      }
      result.push(item)
      arr.push(cur)
    }
  return result
}

export const trimFromData = (() => {
  const checkedSet = new Set()
  function trimWhenString (data: object) {
    if (!data || checkedSet.has(data)) return
    checkedSet.add(data)
    Object.keys(data).forEach(key => {
      if (typeof data[key] === 'string') {
        data[key] = data[key].trim()
      } else if (typeof data[key] === 'object') {
        trimWhenString(data[key])
      }
    })
  }
  return (data) => {
    trimWhenString(data)
    checkedSet.clear()
  }
})()

export function hasChildFilters (filter) {
  return filter && filter.child_filters && filter.child_filters.length
}

export function createFilterFormByFilterData(filterData, filterGroup: FormGroup, fb: FormBuilder) {
  if (hasChildFilters(filterData)) {
    filterData.child_filters.forEach(value => {
      addFilterForm(fb, <FormArray>filterGroup.get('child_filters'))
      // filter.patchValue(value)
    })
  }
}
export function timeWindowToArray (data) {
  try {
    return JSON.parse(data.desc)
  } catch (e) {
    console.error(e)
  }
}
export function timeArrayToTimeWindow (timeValue: [string, number?]) {
  const dict = getTimeDict()
  const [unit, count] = timeValue
  return {
    time: count === undefined ? unit : dict[unit] * count,
    desc: JSON.stringify(timeValue)
  }
}
export function tableFieldsToParams(tableField: null | {[k: string]: any}) {
  const {id, alias, field_type, type, identifier} = tableField || <{[k: string]: any}>{}
  return {
    identifier: id || identifier,
    type: field_type || type,
    alias
  }
}

export function tableFieldCompareWith (a, b, callBack?: (a, b) => void) {
  callBack && callBack(a, b)
  if (typeof a === 'string') {
    return a === b
  } else {
    return a && b &&
      (a.id || a.identifier) === (b.id || b.identifier) &&
      (a.field_type || a.type) === (b.field_type || b.type) &&
      a.alias?.replace(/^\[未授权]/, '') === b.alias?.replace(/^\[未授权]/, '')
      // a.alias?.replace(/^\[.+?]/, '') === b.alias?.replace(/^\[.+?]/, '')
  }
}

export function timeStampToFormInfo (timeStamp) {
  return {
    desc: timestamp2Date(timeStamp, 'yyyy-MM-dd HH:mm:ss'),
    time: timeStamp
  }
}

export function getUsage(x) {
  if (x.includes(":")) {
    return x.substring(x.indexOf(":") + 1);
  } else {
    return x;
  }
}

export function getNameZh(x) {
  if (x.includes(":")) {
    return x.substring(0, x.indexOf(":"));
  } else {
    return x;
  }
}

export function createPathParamForm (fb: FormBuilder, pathParam?) {
  const childFiltersArray = fb.array([])
  const formGroup = createFilterGroup(fb, {}, childFiltersArray)
  const validatorRequired = (type) => {
    return (control: FormControl) => {
      const eventType = pathForm && pathForm.get('target_event.type').value
      return type === eventType && control.dirty && Validators.required(control)
    }
  }
  childFiltersArray.push(
    fb.group({
      type: fb.control('compare'),
      dim: [null, validatorRequired('common_filter')],
      operator: [null, validatorRequired('common_filter')],
      values: fb.control([], validatorRequired('common_filter')),
    })
  );
  childFiltersArray.push(
    fb.group({
      type: fb.control('compare'),
      dim: [null, validatorRequired('common_filter')],
      operator: [null, validatorRequired('common_filter')],
      values: fb.control([], validatorRequired('common_filter')),
    })
  )
  const pathForm = fb.group({
    target_event: fb.group({
      type: ['common_filter', Validators.required],
      filter: formGroup.get('filter'),
      actor_column: [null, validatorRequired('common_filter')],
      funnel_step: fb.group({
        funnel_id: [null, validatorRequired('funnel_step')],
        step: [1, validatorRequired('funnel_step')]
      })
    }),
    show_top_num: [10, Validators.required],
    show_top_path: [10, Validators.required],
    preceding_events: [0, Validators.required],
    following_events: [3, Validators.required],
    merge_same_events: [true],
  })
  if (pathParam && hasChildFilters(pathParam.target_event.filter)) {
    patchFilterForm(fb, childFiltersArray, pathParam.target_event.filter.child_filters)
  }
  return pathForm
}

function consoleTree(node: FormGroup, level= 0) {
  if (level === 0) {
    console.log('%c-------『validateForm』-------', 'color: red;font-weight: bolder;');
    console.groupCollapsed('Root', node.status, environment.hmr ? node : null)
  }
  for (let k in node?.controls) {
    if (!(node.controls[k] instanceof FormControl)) {
      console.group(k, `【${node.controls[k].status}】`, environment.hmr ? node.controls[k] : null)
      consoleTree(node.controls[k] as FormGroup, level + 1)
      console.groupEnd();
    } else {
      console.log(k, `【${node.controls[k].status}】`, environment.hmr ? node.controls[k] : null)
    }
  }
  !level && console.groupEnd();
}
export function validateForm(formGroup: FormGroup): Observable<boolean> {
  return new Observable(subscriber => {
    let afterChecked = false;
    const sub = formGroup.statusChanges.subscribe(v => {
      if (afterChecked && v !== 'PENDING') {
        sub.unsubscribe();
        subscriber.next(formGroup.valid);
        subscriber.complete();
      }
    });
    try {
      const errors = checkAllForm(formGroup);
      consoleTree(formGroup);
      if (errors.length) {
        sub.unsubscribe();
        subscriber.next(false);
        subscriber.complete();
        console.error(errors)
        return;
      }
    } catch (e) {
      console.error(e);
    }
    if (formGroup.pending) {
      afterChecked = true;
    } else {
      sub.unsubscribe();
      subscriber.next(formGroup.valid);
      subscriber.complete();
    }
  });
}

export function fixField(field) {
  if (field && field.type && field.identifier && !field.id && !field.field_type) {
    field.field_type = field.type;
    field.id = field.identifier;
  }
}

export function getFuncDimRules(func: Func): (v: TableField) => boolean {
  switch (func) {
    case Func.Unique:
      return (x: TableField) => !x.time_key && ['derived_column', 'original_column', 'lookup_column'].includes(x?.field_type) || ['funnel', 'metric'].includes(getDimensionType(x.field_type));
    case Func.Average:
    case Func.Maximum:
    case Func.Minimum:
    case Func.Sum:
      return (i: TableField) => (i.aggregable && isNumberType(i.data_type)) || ['funnel', 'metric'].includes(getDimensionType(i.field_type));
    case Func.Count:
    case Func.Activity:
    default:
      return (x: TableField) => ['derived_column', 'original_column', 'lookup_column'].includes(x?.field_type);
  }
}

export function getDistributionValue(key: 'max' | 'min', param: DistributionParam) {
  const val = +param[key];
  return !isBlank(param[key]) && isValidNumber(val) ? val : param['auto_' + key];
}
