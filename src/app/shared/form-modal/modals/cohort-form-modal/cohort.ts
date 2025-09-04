import {FormArray, FormBuilder, FormControl, FormGroup, Validators} from "@angular/forms";
import {createLogicFilterGroup, getFuncDimRules, patchFilterForm} from "../../../utils/form";
import {Filter, FilterType, Func, TableField} from "../../../../interface/base";
import {CommonService} from "../../../../core/services/common.service";
import {map, mergeMap, startWith} from "rxjs/operators";
import {Observable, of, Subject, Subscription} from "rxjs";
import * as moment from 'moment';
import {CohortParam, CohortTimeType, CohortTimeUnit, CohortTrigger} from "../../../../interface/cohort";
import {CohortService} from "../../../../core/services/cohort.service";

const defaultDataSet = {
  "id": 10,
  "type": "Hive",
  "alias": "FusionEventLog"
};

const EVENT_KEY = 'quick_event_id'

let i = 0;

export class Cohort {
  form: FormGroup;
  originData: CohortParam;
  cohortList$: Observable<any>
  fields: TableField[];
  eventDim: TableField;
  id: number;
  datasetChange = new Subject()
  private sub: Subscription;

  constructor(
    private fb: FormBuilder,
    private commonService: CommonService,
    public anonymous: boolean,
    private cohortService?: CohortService
  ) {
    if (this.anonymous) {
      this.id = ++i;
    } else {
      this.fetchCohortList();
    }
    this.createForm()
  }

  createForm() {
    this.form = this.fb.group({
      id: [null],
      name: ['', this.notAnonymousRequired, this.nameRepeatValid],
      dataset: [defaultDataSet, Validators.required],
      description: [''],
      timeType: [CohortTimeType.Daily, Validators.required],
      between: [[], this.timeRangeRequired],
      trigger: [CohortTrigger.Yes, Validators.required],
      actor: [null, Validators.required],
      event: this.fb.group({
        eventId: [],
        trackFilters: createLogicFilterGroup(this.fb, false, 'or')
      }),
      activity: this.fb.group({
        range: [null, this.activityRequired],
        aggregateUnit: [CohortTimeUnit.Days, this.activityRequired],
        rangeUnit: [CohortTimeUnit.Days, this.activityRequired],
        end: [null, this.activityRequired]
      }),
      condition: this.fb.group({
        func: [Func.Count, Validators.required],
        dim: [null, this.funcDimValidator],
        operator: ['gt', Validators.required],
        values: [[0], requiredArray]
      }),
      filter: this.fb.group({
        type: ['logical'],
        operator: ['and'],
        child_filters: this.fb.array([]),
      }),
      time_override: [this.anonymous ? {
        start_offset: 0,
        end_offset: 1,
        start_time_window: 'day',
        end_time_window: 'day'
      } : null]
    })
    this.watchDatasetChange();
  }

  getData(): CohortParam {
    const formData = this.form.getRawValue();
    const {condition, event, filter, between, activity, dataset} = formData
    const [start, end] = between as [Date, Date];
    if (dataset.id == 10) {
      if (event.eventId?.length) {
        const dim = this.fields.find(i => i.alias === EVENT_KEY)
        filter.child_filters.push({
          dim,
          type: FilterType.Compare,
          operator: 'in',
          values: event.eventId
        })
      }
    } else {
      if (event.trackFilters?.child_filters?.length) {
        filter.child_filters.push(event.trackFilters)
      }
    }
    if (!this.id) {
      this.id = ++i
    }
    const data: CohortParam = {
      id: this.id,
      name: formData.name,
      table: formData.dataset,
      description: formData.description,
      actor: formData.actor,
      aggregator: {
        func: condition.func,
        dim: condition.dim,
        activity_granularity: ''
      },
      cohort_filter: {
        type: FilterType.Compare,
        operator: condition.operator,
        values: condition.values,
      },
      filter: filter,
      unsaved: !this.originData || this.form.dirty
    }
    if (formData.timeType === CohortTimeType.Given) {
      data.time_override = {
        start: start?.getTime(),
        end: end?.getTime()
      }
    }
    if (condition.func === Func.Activity) {
      data.time_filter = {
        start: moment(activity.end).subtract(activity.range, activity.rangeUnit.toLowerCase()).valueOf(),
        end: activity.end?.getTime(),
        time_range_desc: `${activity.range} ${activity.rangeUnit}`
      }
      data.time_override = {
        start: start?.getTime(),
        end: end?.getTime()
      }
      data.aggregator.func = Func.Unique;
      data.aggregator.activity_granularity = activity.aggregateUnit;
      data.aggregator.dim = this.fields.find(i => i.time_key)
    }
    if (formData.time_override) {
      data.time_override = formData.time_override
    }
    if (this.anonymous) {
      data.name = null;
    }
    return data
  }

  setData(data: CohortParam) {
    if (!data) {
      this.resetForm();
      return;
    }
    this.originData = data;
    const {aggregator, cohort_filter, filter, time_filter, id} = data;
    const time_override = data.time_override || {};
    this.id = id;
    const filters = [...filter.child_filters];
    let timeType = cohort_filter.filter_time_desc?.type;
    let between = []
    if (time_filter?.start && time_filter?.end) {
      timeType = CohortTimeType.Given;
      between = [new Date(time_filter.start), new Date(time_filter.end)]
      if ((!time_override || !Object.keys(time_override).length)) {
        time_override.start = time_filter.start;
        time_override.end = time_filter.end;
      }
    }
    // 兼容新旧time格式
    if (time_override?.start && time_override?.end) {
      timeType = CohortTimeType.Given;
      between = [new Date(time_override.start), new Date(time_override.end)]
    }
    if (
      time_override && time_override.start_offset === -1 && time_override.end_offset === 0
      && time_override.end_time_window === 'day' && time_override.start_time_window === 'day'
    ) {
      timeType = CohortTimeType.Daily
    }
    timeType = timeType || CohortTimeType.Daily;

    const formData: any = {
      id: id,
      name: data.name,
      dataset: data.table,
      description: data.description,
      timeType,
      between,
      trigger: cohort_filter.operator === 'lteq' && String(cohort_filter.values?.[0]) === '0' ?
        CohortTrigger.No : CohortTrigger.Yes,
      event: this.parseEvent(filters, data.table.id),
      actor: data.actor,
      condition: {
        func: aggregator.activity_granularity ? Func.Activity : aggregator.func,
        dim: aggregator.dim,
        operator: cohort_filter.operator,
        values: cohort_filter.values
      },
      time_override: time_override,
      filter: {...filter, child_filters: filters},
    }
    const activity = this.parseActivity(data)
    if (activity) {
      formData.activity = activity;
    }
    patchFilterForm(this.fb, this.form.get('event.trackFilters.child_filters') as FormArray, formData.event.trackFilters.child_filters)
    patchFilterForm(this.fb, this.form.get('filter.child_filters') as FormArray, filters)
    this.form.patchValue(formData);
  }


  resetForm() {
    const filterArr = this.form.get('filter.child_filters') as FormArray;
    while (filterArr.length) {
      filterArr.removeAt(0);
    }
    this.form.reset(defaultCohortValue(this.anonymous))
  }

  destroy() {
    this.sub.unsubscribe();
    this.datasetChange.complete();
    this.datasetChange.unsubscribe();
  }

  private watchDatasetChange() {
    this.sub = this.form.get('dataset').valueChanges
      // .pipe(tap(v => this.datasetChange.next(v)))
      .pipe(startWith(this.form.get('dataset').value))
      .pipe(mergeMap(v => this.commonService.getDimensionCache({table_id: v.id})))
      .subscribe(v => {
        this.fields = v;
        this.eventDim = v.find(i => i.alias === EVENT_KEY);
      })
  }

  private parseActivity(param: CohortParam) {
    const aggregateUnit = param.aggregator?.activity_granularity;
    if (aggregateUnit) {
      const [range, rangeUnit] = param.time_filter?.time_range_desc.split(' ') || []
      return {
        range,
        aggregateUnit,
        rangeUnit,
        operator: param.cohort_filter.operator,
        values: param.cohort_filter.values?.[0],
        end: new Date(param.time_filter.end)
      }
    }
  }

  private parseEvent(filters: Filter[], tableId: number) {
    const event = {
      eventType: [],
      app: [],
      page: [],
      eventId: [],
      trackFilters: {
        operator: 'or',
        type: FilterType.Logical,
        child_filters: []
      } as Filter
    }
    if (tableId !== 10 && filters[filters.length - 1]?.child_filters?.length) {
      const lastFilter = filters[filters.length - 1]
      if (
        lastFilter.type === FilterType.Logical
        && lastFilter.operator === 'or'
        && lastFilter.child_filters?.length
        && lastFilter.child_filters.every(i =>
          i.type === FilterType.Logical && i.child_filters?.length === 1
          && i.child_filters[0].dim && i.child_filters[0].type === 'predefine'
        )
      ) {
        filters.pop();
        event.trackFilters.child_filters.push(...lastFilter.child_filters)
      }
    }
    for (let i = 0; i < filters.length; i++) {
      const filter = filters[i];
      let key = '';
      let op = '';
      switch (filter.dim?.alias) {
        case EVENT_KEY:
          op = 'in';
          key = 'eventId';
          break
      }
      if (key && filter.values?.length) {
        event[key] = filter.values;
        filters.splice(i, 1)
        i--;
      }
    }
    return event;
  }

  private fetchCohortList() {
    this.cohortList$ = this.cohortService.listCohorts({fetch_all: 1}, true)
  }

  private nameRepeatValid = (control: FormControl) => this.anonymous ? of(null) : this.cohortList$.pipe(
    map(v => v.some(i => i.id !== this.id && i.name === control.value?.trim()) ? {repeat: true} : null)
  )
  private notAnonymousRequired = (control: FormControl) => this.anonymous ? null : Validators.required(control);
  private activityRequired = (control: FormControl) => this.form?.get('condition.func')?.value === Func.Activity ? Validators.required(control) : null;
  private timeRangeRequired = (control: FormControl) =>
    this.form?.get('timeType').value === CohortTimeType.Given ? requiredArray(control, 2) : null;
  private funcDimValidator = (control: FormControl) => {
    const func = control?.parent?.get('func')?.value as Func;
    switch (func) {
      case Func.Unique:
      case Func.Average:
      case Func.Maximum:
      case Func.Minimum:
      case Func.Sum:
        if (!control.value) {
          return {required: true}
        }
        if (!getFuncDimRules(func)(control.value)) {
          return {typeError: true}
        }
        return;
      case Func.Count:
      case Func.Activity:
      default:
        return null;
    }
  }
}

function requiredArray(control: FormControl, length = 1) {
  const error = Validators.required(control);
  if (!error) {
    if (control.value.length < length) {
      return {required: true}
    }
  } else {
    return error
  }
}


function defaultCohortValue(anonymous) {
  return {
    dataset: defaultDataSet,
    timeType: CohortTimeType.Daily,
    trigger: CohortTrigger.Yes,
    condition: {
      func: Func.Count,
      operator: 'gt',
      values: ['0']
    },
    filter: {
      type: 'logical',
      operator: 'and',
      child_filters: [],
    },
    time_override: anonymous ? {
      start_offset: 0,
      end_offset: 1,
      start_time_window: 'day',
      end_time_window: 'day'
    } : null
  }
}
