import {Injectable} from '@angular/core';
import {FormArray, FormBuilder, FormControl, FormGroup, Validators} from "@angular/forms";
import {ActivatedRoute} from "@angular/router";
import {TrackServerReqService} from "../../../core/services/track-server-req.service";
import {debounceTime, distinctUntilChanged, mergeMap, tap} from "rxjs/operators";
import {CommonService} from "../../../core/services/common.service";
import {ChartFilter, FieldCategory, Func, TableField, ViewStyle} from "../../../interface/base";
import {TimeOverride} from "../../../interface/cohort";
import {
  aggregatorDimValidator,
  createEmptyFilterGroup, createFilterForm,
  fixFilterFormGroup,
  tableFieldCompareWith
} from "../../../shared/utils/form";
import {
  AggregatorParam,
  DistributionAnalysisParam,
  EventAnalysisField,
  EventAnalysisParam, FunnelAnalysisParam,
} from "../../../interface/query";
import {MetaService} from "../../../core/services/meta.service";
import {ExploreService} from "../../../core/services/explore.service";
import {Location} from "@angular/common";
import {EventFieldsService} from "../event-fields.service";
import {AnalyticsCommon} from "../analytics-common";
import {DashboardService} from "../../../core/services/dashboard.service";
import {NzNotificationService} from "ng-zorro-antd";
import {FormModalService} from "../../../shared/form-modal/form-modal.service";
import {TTOption} from "../../../shared/tt-cascader/interface";
import {of} from "rxjs";


@Injectable()
export class DistributionAnalyticsService extends AnalyticsCommon {
  form: FormGroup = this.fb.group({
    labels: [[]],
    groupBy: this.fb.group({
      type: ['compare'],
      dim: [null, Validators.required],
      operator: ['eq'],
      values: []
    }),
    dimension: this.fb.array([]),
    crowds: this.fb.array([]),
    time: [null, Validators.required],
    resolution: [],
    filters: createEmptyFilterGroup(this.fb, 'basic_filter', true),
    custom: this.fb.group({
      showResolution: [false],
      showTimeCompare: [false],
      timeCompare: [{time: -1000 * 3600 * 24, desc: '1 day before'}],
      topN: [10]
    }),
    dimensionValues: [[]],
    compareType: ['dim'],
    state: [null],
    view: [ViewStyle.distribution, Validators.required],
    source: ['distribution'],
    aggregator: this.fb.group({
      func: [Func.Unique, Validators.required],
      dim: [null, aggregatorDimValidator]
    }),
    stepSection: [15, disValid],
    stepSize: [],
    stepMin: [],
    stepMax: [],
    max: [95, boxValid],
    min: [5, boxValid],
    low: [25, boxValid],
    high: [75, boxValid],
    middle: [50, boxValid],
    avg: [false],
    percentNum: [95, timeValid],
    showRate: [false]
  })
  private defaultActorKey: TableField;
  dimensionOptions: TTOption[] = [];

  constructor(
    protected fb: FormBuilder,
    protected location: Location,
    protected activatedRoute: ActivatedRoute,
    protected tsr: TrackServerReqService,
    protected commonService: CommonService,
    protected exploreService: ExploreService,
    protected metaService: MetaService,
    protected eventFieldsService: EventFieldsService,
    protected dashboardService: DashboardService,
    protected nzNotificationService: NzNotificationService,
    protected formModalService: FormModalService,
  ) {
    super(
      fb, location, activatedRoute, tsr,
      commonService, exploreService, metaService,
      eventFieldsService, dashboardService, nzNotificationService,
      formModalService
    );
    this.reset();
    this.init();
  }

  protected init() {
    super.init();

    const dimensionChange = this.form.get('dimension').valueChanges
      .pipe(debounceTime(100))
      .pipe(distinctUntilChanged((a, b) => a?.length === b?.length && a.every((e, i) => tableFieldCompareWith(e?.field, b[i]?.field))))
      .pipe(mergeMap(() => this.updateDimensionValues()))
      .subscribe(v => this.checkChangeView())

    const dimensionValuesChange = this.form.get('dimensionValues').valueChanges.subscribe(v => this.checkChangeView())
    const crowdsChange = this.form.get('crowds').valueChanges.subscribe(v => this.checkChangeView())
    const compareTypeChange = this.form.get('compareType').valueChanges.subscribe(v => this.checkChangeView())

    this.commonService.getDimensionCache({table_id: String(this.tsr.currentApp.factTableId)}).subscribe(v => {
      this.defaultActorKey = v.find(i => i.actor_key);
      if (!this.queryKey && this.defaultActorKey) {
        this.form.patchValue({aggregator: {func: Func.Unique, dim: this.defaultActorKey}})
      }
    })

    this.subs.push(dimensionChange,dimensionValuesChange, crowdsChange, compareTypeChange);
  }

  checkChangeView() {
    const hasCompare = this.hasCompare();
    const view = this.form.get('view').value;
    if (view === ViewStyle.time && !hasCompare) {
      this.form.get('view').setValue(ViewStyle.box)
    } else if (view === ViewStyle.box && hasCompare) {
      this.form.get('view').setValue(ViewStyle.time)
    }
  }

  hasCompare() {
    const compareType = this.form.get('compareType').value;
    if (compareType === 'crowd') {
      return (this.form.get('crowds') as FormArray).length > 1;
    } else {
      return this.form.get('dimension').value?.length && this.form.get('dimensionValues').value?.length > 0
    }
  }

  updateDimensionValues() {
    const columnId = this.form.get('dimension').value?.[0]?.field?.id;
    if (!columnId) {
      return of([])
    }
    return this.commonService.getFieldValueCache(this.tsr.currentApp.factTableId, columnId)
      .pipe(tap(v => {
        this.dimensionOptions = v.map(i => ({value: i.value, label: i.desc || i.value}));
      }));
  }

  getEvents(): string[] {
    return [];
  }

  updateDimensionFields() {
    return this.eventFieldsService.updateDimensionFields(this.getLabels(), this.getEvents())
  }

  reset(data?: DistributionAnalysisParam) {
    console.log("RESET", data);
    this.patchEventsForm(data?.dimension || [], this.form.get('dimension') as FormArray)
    this.patchEventsForm(data?.crowds || [], this.form.get('crowds') as FormArray)
    fixFilterFormGroup(this.fb, this.form.get('filters.filter') as FormGroup, data?.filters?.filter);
    this.form.reset(data || {
      labels: [],
      events: [],
      dimension: [],
      crowds: [],
      compareType: 'dim',
      time: {
        start_time_window: 'day',
        end_time_window: 'day',
        start_offset: -7,
        end_offset: 0
      } as TimeOverride,
      resolution: 1000 * 3600 * 24,
      groupBy: {
        type: 'compare',
        dim: null,
        operator: null,
        values: [],
      },
      filters: {
        name: 'basic_filter',
        filter: {
          type: 'logical',
          operator: 'and',
          child_filters: [
            {
              type: 'compare',
              dim: null,
              operator: null,
              values: [],
            }
          ],
        }
      },
      custom: {
        topN: 10
      },
      aggregator: {
        func: Func.Unique,
        dim: this.defaultActorKey
      },
      stepSection: 15,
      stepSize: null,
      stepMin: null,
      stepMax: null,
      max: 95,
      min: 5,
      low: 25,
      high: 75,
      middle: 50,
      avg: false,
      showRate: false,
      percentNum: 95,
      dimensionValues: [],
      view: ViewStyle.distribution,
      source: 'distribution',
    })
  }

  patchEventsForm(value: EventAnalysisField[], formArray: FormArray) {
    this.eventFieldsService.patchEventsForm(value, formArray)
  }
}


function boxValid(control: FormControl) {
  return control.parent?.get('view')?.value === ViewStyle.box ? Validators.required(control) : null;
}
function timeValid(control: FormControl) {
  return control.parent?.get('view')?.value === ViewStyle.time ? Validators.required(control) : null;
}
function disValid(control: FormControl) {
  return control.parent?.get('view')?.value === ViewStyle.distribution ? Validators.required(control) : null;
}
