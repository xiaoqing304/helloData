import {Component, EventEmitter, Input, OnInit, Output, ViewChild} from '@angular/core';
import {FormArray, FormBuilder, FormControl, FormGroup, Validators} from "@angular/forms";
import {CommonService} from "../../../../core/services/common.service";
import {distinctUntilChanged} from "rxjs/operators";
import {createWindowMetric, generateCascader, getMeasureFuncDict, getTimeWindow} from "../../../utils/dictionary";
import {Observable, Subscription} from "rxjs";
import {
  checkAllForm,
  patchFilterForm,
  tableFieldCompareWith,
  tableFieldsToParams,
  timeArrayToTimeWindow,
  timeWindowToArray
} from "../../../utils/form";
import {MetricService} from "../../../../core/services/metric.service";
import {MeasureFormGroupComponent} from "../../../measure-form-group/measure-form-group.component";
import {NzMessageService} from "ng-zorro-antd";
import {Mode} from "../../form-modal.type";
import {CompositeFormComponent} from "./composite-form/composite-form.component";
import {TtI18nBase} from "../../../i18n/tt-i18n.base";
import {I18nService} from "../../../../core/services/i18n.service";
import {Dataset, FilterMode, MetricType, TableField} from "../../../../interface/base";

@Component({
  selector: 'app-metric-edit-modal',
  templateUrl: './metric-edit-modal.component.html',
  styleUrls: ['./metric-edit-modal.component.css']
})
export class MetricEditModalComponent extends TtI18nBase implements OnInit {

  private _visible: boolean = false;
  @Output() visibleChange = new EventEmitter<boolean>();
  @Output() cancel = new EventEmitter<void>();
  @Output() requestError = new EventEmitter<any>();
  @Output() requestSuccess = new EventEmitter<void>();
  @Input() mode: Mode = 'New';
  @Input() metricId: string | number | null;
  @Input() tableId: number | null = 10;
  @Input() defaultMetricType: MetricType = MetricType.PerActor;
  @Input() isCompound: boolean = false;
  @Input() set visible (value: boolean) {
    this._visible = value
    if (value) {
      this.formDataInit()
    } else {
      this.formReset()
    }
  } get visible () {
    return this._visible
  }
  @ViewChild(CompositeFormComponent) compositeFormView: CompositeFormComponent;
  @ViewChild('aggregatorView') aggregatorView: MeasureFormGroupComponent;
  @ViewChild('customAggregatorView') customAggregatorView: MeasureFormGroupComponent;
  @ViewChild('denominatorAggregatorView') denominatorAggregatorView: MeasureFormGroupComponent;
  MetricType = MetricType
  FilterMode = FilterMode
  form: FormGroup;
  compoundForm: FormGroup;
  dataSets: Dataset[] = [];
  dimensions: TableField[] = [];
  actorKeyList: TableField[] = [];
  sub: Subscription[] = []
  timeWindow: any[];
  loading = false;
  isPreActor = true;
  needTime = false;
  needTimeOffset = false;
  infoLoading = false;
  requestLoading = false;
  windowMetrics = [];
  allMetricNames: any[] = [];
  overrideType: 'time_range' | 'time_window' = 'time_range';
  measureFuncDict = getMeasureFuncDict(true);
  compositeMetrics = [];
  allowEdit = true;

  get title () {
    return this.i18nText(`metric.modal.title.${this.mode}${this.isPreActor ? 'Metric' : 'Measure'}` ) ||
      `${this.mode} ${this.isPreActor ? 'Metric' : 'Measure'}`
  }

  get username() {
    return this.commonService.username;
  }

  currentIndex = 0
  constructor(
    private fb: FormBuilder,
    private commonService: CommonService,
    private metricService: MetricService,
    private msg: NzMessageService,
    protected i18nService: I18nService
  ) {
    super(i18nService);
    this.formInit()
  }

  ngOnInit() {
    this.getDataSet()
    this.getTimeWindowOptions()
  }

  isSuperman() {
    return this.commonService.isSuperman();
  }

  getDataSet () {
    this.commonService.getDatasetCache().subscribe(value => {
      this.dataSets = value
      if (this.mode === 'New') this.form.patchValue({table: value.find(i => i.id === this.tableId)})
    })
  }

  getTimeWindowOptions () {
    const oriWindow = getTimeWindow();
    delete oriWindow['auto'];
    this.timeWindow = generateCascader(oriWindow);
  }

  postCompositeMetric(isNew: boolean = false) {
    const {name, table_id, filter, composite, description, id, filter_id} = this.compoundForm.getRawValue()
    const [first, second] = composite.metrics
    const params: {[k: string]: any} = {
      name: name.trim(),
      table_id, filter, description,
      expression: composite.expression,
      first_metric_id: first && first.id || first,
      second_metric_id: second && second.id || second || -1,
      metric_type: 'composite_metric',
    }
    let req = null
    if (!isNew) {
      params.id = id
      params.filter_id = filter_id
      req = () => this.metricService.updateCompositeMetric(params)
    } else {
      req = () => this.metricService.createCompositeMetric(params)
    }
    req().subscribe(v => {
        this.msg.success(isNew ? '新建成功' : '修改成功')
        this.requestSuccess.emit()
        this.requestLoading = false
      }, error => {
        this.requestError.emit()
        this.msg.error(isNew ? '新建失败' : '修改失败')
        this.requestLoading = false
      });
  }

  getComMetricDetail () {
    this.infoLoading = true
    this.metricService.getCompositeMetric(this.metricId)
      .subscribe(v => {
        this.setCompoundFormValue(v)
        this.allowEdit = this.isSuperman() || v['username'] === this.username;
        setTimeout(() => {
          this.infoLoading = false
        }, 800)
      }, error => {
        this.infoLoading = false
        this.compoundForm.disable({onlySelf: false})
      });
  }

  getCompositeList() {
    this.metricService.getCompositeMetricList().subscribe(v => {
      this.compositeMetrics = (<any[]>v).map(i => i.name)
    })
  }

  updateMetric (params) {
    params.id = this.metricId
    this.metricService.updateMetric(params)
      .subscribe(v => {
        this.msg.success('修改成功')
        this.requestSuccess.emit()
        this.requestLoading = false
      }, error => {
        this.msg.error('修改失败')
        this.requestError.emit()
        this.requestLoading = false
      });
  }

  createMetric (params) {
    this.metricService.createMetric(params)
      .subscribe(v => {
        this.msg.success('新建成功')
        this.requestSuccess.emit()
        this.requestLoading = false
      }, error => {
        this.requestError.emit()
        this.msg.error('新建失败')
        this.requestLoading = false
      });
  }

  getMetricDetail () {
    this.infoLoading = true
    this.metricService.getMetricDetail({ metric_id: this.metricId })
      .subscribe(v => {
        this.setFormValue(v)
        this.allowEdit = this.isSuperman() || v['username'] === this.username;
        setTimeout(() => {
          this.infoLoading = false
        }, 800)
      }, error => {
        this.infoLoading = false
        this.form.disable({onlySelf: false})
      });
  }

  getDimensionList (tableId) {
    if (!tableId) return
    this.commonService.getDimensionCache({table_id: tableId}).subscribe(list => {
      this.dimensions = list
      const actorKeyList = []
      list.forEach(tableField => {
        if (tableField.actor_key) actorKeyList.push(tableField)
      })
      this.actorKeyList = actorKeyList
    })
  }

  getALlMetric () {
    this.metricService.listMetrics({
      fetch_all: 1,
      table_id: 1
    }).subscribe(list => {
      this.allMetricNames = list as any[];
    })
  }

  getWindowMetrics (metric) {
    if (metric.name) this.windowMetrics = createWindowMetric(metric.name)
  }

  watchWindowMetrics () {
    const windowMetric = this.form.get('time_override.window_metrics').valueChanges
      .subscribe(value => {
        if (value) {
          this.getWindowMetrics(this.form.getRawValue())
        } else {
          this.windowMetrics = []
        }
      })
    this.sub.push(windowMetric)
  }

  formInit () {
    this.form = this.fb.group({
      metric_type: [MetricType.PerActor, Validators.required],
      name: [null, (control: FormControl) => {
        if (control.dirty && !control.value) {
          return {required: true}
        }
        if (control.dirty &&
          this.allMetricNames.find(i => i.name === control.value && i.table_id === control.parent?.get('table').value?.id)) {
          return {error: true, duplicated: true }
        }
        return null
      }],
      table: [null, Validators.required],
      aggregator: this.fb.group({
        func: [null, Validators.required],
        dim: [null, (control: FormControl) => {
          const func = this.form && this.form.get('aggregator.func')
          if (func && func.value && func.value !== 'Count Events' && control.dirty && !control.value) {
            return {required: true}
          }
          return null
        }]
      }),
      filter: this.createFilters(),
      description: [],
      // per
      time_override: [],
      actor: [null, (control: FormControl) => {
        if (this.form && this.form.get('metric_type').value === MetricType.PerActor && control.dirty && !control.value) {
          return {required: true}
        }
        return null
      }],
      // ratio
      time_offset: [null],
      has_fraction: [false],
      denominator_aggregator:  this.fb.group({
        func: [null, (control: FormControl) => {
          if (this.form && this.form.get('metric_type').value === MetricType.Ratio && control.dirty && !control.value) {
            return {required: true}
          }
          return null
        }],
        dim: [null, (control: FormControl) => {
          const func = this.form && this.form.get('denominator_aggregator.func')
          if (func && func.value && func.value !== 'Count Events' && control.dirty && !control.value) {
            return {required: true}
          }
          return null
        }]
      }),
      denominator_filter: this.createFilters(),
      display_param: this.fb.group({
        format: ['number']
      })
    })
    this.watchTableChange()
    this.watchAggregatorChange()
    // this.watchWindowMetrics()
    this.initCompoundForm()
  }

  initCompoundForm() {
    this.compoundForm = this.fb.group({
      id: [],
      filter_id: [],
      name: [null, (control: FormControl) => {
        if (control.dirty && !control.value) {
          return {required: true}
        }
        if (control.dirty && this.compositeMetrics.includes(control.value)) {
          return {error: true, duplicated: true }
        }
        return null
      }],
      filter: this.createFilters(),
      description: [''],
      composite: [null, Validators.required],
      table_id: [this.tableId, Validators.required]
      // time_override: this.fb.group({
      //   timeRange: [],
      //   time_window: [],
      //   window_metrics: [false]
      // }),
    })
    this.compoundForm.get('table_id').disable()
  }

  formDataInit () {
    if (this.metricId) {
      if (this.isCompound) {
        this.getComMetricDetail()
        this.getCompositeList()
        return
      } else {
        this.getMetricDetail()
      }
    } else {
      this.form.patchValue({
        table: this.dataSets.find(i => i.id === this.tableId),
        metric_type: this.defaultMetricType
      })
      this.compoundForm.patchValue({table_id: this.tableId})
      this.changeDisabledFormItem()
    }
    this.currentIndex = this.isCompound ? 2 : this.defaultMetricType === MetricType.PerActor ? 0 : 1;
    this.getALlMetric()
  }

  formReset () {
    this.removeFilters(<FormArray>this.form.get('filter.child_filters'))
    this.removeFilters(<FormArray>this.compoundForm.get('filter.child_filters'))
    this.removeFilters(<FormArray>this.form.get('denominator_filter.child_filters'))
    this.form.reset({
      metric_type: MetricType.PerActor,
      filter: {
        type: 'logical',
        operator: 'and'
      },
      denominator_filter: {
        type: 'logical',
        operator: 'and'
      }
    })
    this.form.markAsUntouched({onlySelf: false})
    this.form.markAsPristine({onlySelf: false})
    this.metricId = ''
    this.mode = 'New'
    this.needTime = false
    this.needTimeOffset = false
    this.infoLoading = false
    this.isPreActor = true
    this.currentIndex = 0
    this.compoundForm.reset({
      filter: {
        type: 'logical',
        operator: 'and'
      },
      table_id: this.tableId
    })
  }

  createFilters () {
    return this.fb.group({
      type: ['logical'],
      operator: ['and'],
      child_filters: this.fb.array([]),
    })
  }
  removeFilters (formArray: FormArray) {
    while (formArray.length) {
      formArray.removeAt(0)
    }
  }

  setCompoundFormValue(v: {[k:string]: any}) {
    v = v || {}
    this.currentIndex = 2;
    const {name, table_id, filter, expression, first_metric_id, second_metric_id, description, id, filter_id} = v
    const formValue = {
      name, table_id, filter, description, id, filter_id,
      composite: {
        expression,
        metrics: [first_metric_id, second_metric_id].filter(i => i >= 0)
      }
    }
    if (this.mode === 'Copy') {
      formValue.name = ''
    }
    this.compoundForm.patchValue(formValue)
    setTimeout(() => {
      patchFilterForm(this.fb, this.compoundForm.get('filter.child_filters') as FormArray, formValue?.filter?.child_filters || [])
      this.compoundForm.patchValue(formValue)
      this.changeDisabledFormItem()
    })
  }

  setFormValue (detail) {
    this.isPreActor = detail.metric_type === MetricType.PerActor;
    this.currentIndex = this.isPreActor ? 0 : 1;
    this.form.patchValue({metric_type: detail.metric_type})
    if (this.mode === 'Copy') {
      detail.name = ''
    }
    if (detail.denominator_aggregator) {
      detail.denominator_aggregator = {
        ...detail.denominator_aggregator,
        percent_num: detail.denominator_aggregator?.percent_num?.[0],
        func: Object.keys(this.measureFuncDict).find(key => this.measureFuncDict[key] === detail.denominator_aggregator.func)
      }
    } else {
      detail.denominator_aggregator = {}
    }
    if (!detail.filter) detail.filter = {}
    if (!detail.denominator_filter) detail.denominator_filter = {}
    if (detail.aggregator) {
      detail.aggregator = {
        ...detail.aggregator,
        percent_num: detail.aggregator?.percent_num?.[0],
        func: detail.aggregator.activity_granularity ? 'Activity' :
          Object.keys(this.measureFuncDict).find(key => this.measureFuncDict[key] === detail.aggregator.func)
      }
      if (detail.has_fraction) {
        detail.denominator_aggregator = {
          ...detail.aggregator
        }
      }
    } else {
      detail.aggregator = {}
    }
    // if (detail.time_override.start && detail.time_override.end) {
    //   this.needTime = true
    //   this.overrideType = "time_range"
    //   detail.time_override.timeRange = [new Date(detail.time_override.start), new Date(detail.time_override.end)]
    // }else if (detail.time_override.time_window && detail.time_override.time_window.desc) {
    //   this.needTime = true
    //   this.overrideType = "time_window"
    //   detail.time_override.time_window = timeWindowToArray(detail.time_override.time_window)
    // } else {
    //   this.needTime = false
    // }
    if (detail.time_offset && detail.time_offset.time) {
      this.needTimeOffset = true
      detail.time_offset = timeWindowToArray(detail.time_offset)
    } else {
      this.needTimeOffset = false
    }
    setTimeout(() => {
      if (detail.metric_type === MetricType.Ratio) {
        patchFilterForm(this.fb, this.form.get('denominator_filter.child_filters') as FormArray, detail?.denominator_filter?.child_filters || [])
      }
      patchFilterForm(this.fb, this.form.get('filter.child_filters') as FormArray, detail?.filter?.child_filters || [])
      this.form.patchValue(detail)
      this.changeDisabledFormItem()
    })
  }

  changeDisabledFormItem () {
    if (this.mode === 'Edit') {
      this.form.get('name').disable()
      this.form.get('table').disable()
      this.compoundForm.get('name').disable()
    } else {
      this.form.get('name').enable()
      this.form.get('table').enable()
      this.compoundForm.get('name').enable()
    }
    if (this.tableId) {
      this.form.get('table').disable()
    }
  }

  getParams () {
    const params = {
      ...this.form.getRawValue(),
      aggregator: this.form.value.metric_type === MetricType.PerActor ? this.aggregatorView.getFormParams() : this.customAggregatorView.getFormParams()
    }
    if (params.metric_type === MetricType.Ratio && !params.has_fraction) {
      params.denominator_aggregator = this.denominatorAggregatorView.getFormParams()
    } else { // 非Ratios时，下三项置空
      params.denominator_aggregator = null
      params.denominator_filter = null
      params.time_offset = null
    }
    if (params.metric_type !== MetricType.PerActor) {
      params.actor = null
      params.time_offset = this.needTimeOffset ? params.time_offset && timeArrayToTimeWindow(params.time_offset) : null
    }
    // params.time_override = this.transformTimeOverrideParams(params.time_override, params.metric_type)
    if (params.actor) {
      params.actor = tableFieldsToParams(params.actor)
    }
    return params
  }

  transformTimeOverrideParams (time_override, metric_type) {
    if (metric_type !== MetricType.PerActor || !this.needTime) {
      return {start: null, end: null, time_window: null, window_metrics: false}
    }
    const {timeRange, time_window, window_metrics} = time_override
    if (this.overrideType === 'time_window') {
      return {
        start: null,
        end: null,
        time_window: time_window && timeArrayToTimeWindow(time_window),
        window_metrics
      }
    } else {
      return {
        start: timeRange && new Date(timeRange[0]).getTime(),
        end: timeRange && new Date(timeRange[1]).getTime(),
        time_window: null,
        window_metrics: false
      }
    }
  }

  watchTableChange () {
    let prevVal = null
    const tableSub = this.form.get('table').valueChanges
      .pipe(
        distinctUntilChanged(
          (x: Dataset | null, y: Dataset | null) => {
            prevVal = x
            return x && y && x.id === y.id
          }
        )
      ).subscribe(table => {
        if (table && prevVal && table.id !== prevVal.id) {
          this.form.reset({
            name: this.form.get('name').value,
            metric_type: this.form.get('metric_type').value,
            table: table,
            filter: {
              type: 'logical',
              operator: 'and',
              child_filters: this.form.get('filter.child_filters').value.map(i => ({type: 'compare'}))
            },
            denominator_filter: {
              type: 'logical',
              operator: 'and',
              child_filters: this.form.get('denominator_filter.child_filters').value.map(i => ({type: 'compare'}))
            },
            has_fraction: this.form.get('has_fraction').value
          })
          this.form.markAsPristine({onlySelf: false})
          this.form.markAsUntouched({onlySelf: false})
        }
        if (table) this.getDimensionList(table.id)
    })
    this.sub.push(tableSub)
  }

  watchAggregatorChange () {
    const agrSub = this.form.get('aggregator').valueChanges.subscribe(value => {
      if (this.form.get('has_fraction').value
        && this.form.get('metric_type').value === MetricType.Ratio)
      {
        this.setDenAggregator(value)
      }
    })
    this.sub.push(agrSub)
    this.sub.push(this.form.get('aggregator.func').valueChanges.subscribe(v => {
      if (v === 'Average' && this.form.get('metric_type').value === MetricType.Ratio) {
        this.changeMetricType(MetricType.Custom)
      }
    }))
  }

  setDenAggregator ({func, dim}) {
    this.form.get('denominator_aggregator').patchValue({func, dim})
  }

  visibleChangeHandler (val) {
    this.visible = val
    this.visibleChange.emit(val)
    if (!val) this.cancel.emit()
  }

  validateForm (): Observable<boolean> {
    return new Observable(subscriber => {
      checkAllForm(this.currentIndex === 2 ? this.compoundForm : this.form)
      setTimeout(() => {
        subscriber.next(this.currentIndex === 2 ?
          !this.compositeFormView.errorInput && this.compoundForm.valid
          :  this.form.valid)
        subscriber.complete()
      })
    })
  }

  okHandler () {
    this.requestLoading = true
    this.validateForm().subscribe(valid => {
      if (!valid) {
        this.msg.error('表单填写有误')
        this.requestLoading = false
        return
      }
      if (this.currentIndex === 2) {
        this.postCompositeMetric(this.mode !== 'Edit')
        return
      }
      const params = this.getParams()
      if (this.mode === 'Edit') {
        this.updateMetric(params)
      } else {
        this.createMetric(params)
      }
    })
  }

  tabChangeHandler (index: number) {
    this.currentIndex = index
    switch (index) {
      case 0:
        this.changeMetricType(MetricType.PerActor)
        return
      case 1:
        this.changeMetricType(MetricType.Custom)
        break
      case 2:
        this.showCompoundMetric()
        break
    }
  }

  showCompoundMetric () {
    this.compositeFormView.fetchMetricList()
  }

  changeMetricType (type: MetricType, hasFraction?: boolean): void {
    const values: {[k: string]: string | boolean} = {metric_type: type}
    if (type === MetricType.Ratio) {
      values.has_fraction = hasFraction
    }
    this.isPreActor = type === MetricType.PerActor
    this.form.patchValue(values)
  }

  changeToRatio (hasFraction: boolean): void {
    if (hasFraction) {
      const aggregator = this.form.get('aggregator').value;
      this.setDenAggregator(aggregator)
    }
    this.changeMetricType(MetricType.Ratio, hasFraction)
  }

  compareWith (a, b) {
    return tableFieldCompareWith(a, b)
  }
  idCompareWidth (a, b) {
    return a && b && a.id === b.id
  }
}
