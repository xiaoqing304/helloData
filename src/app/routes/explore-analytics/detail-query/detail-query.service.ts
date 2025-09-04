import {Injectable} from '@angular/core';
import {FormArray, FormBuilder, FormControl, FormGroup, Validators} from "@angular/forms";
import {ActivatedRoute} from "@angular/router";
import {TrackServerReqService} from "../../../core/services/track-server-req.service";
import {debounceTime, distinctUntilChanged, mergeMap, tap} from "rxjs/operators";
import {CommonService} from "../../../core/services/common.service";
import {FieldCategory, Filter, Func, TableField, ViewStyle} from "../../../interface/base";
import {TimeOverride} from "../../../interface/cohort";
import {
  createEmptyFilterGroup,
  fixFilterFormGroup,
  patchFilterForm,
  tableFieldCompareWith
} from "../../../shared/utils/form";
import {
  DetailQueryParam,
  EventAnalysisField,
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
export class DetailQueryService extends AnalyticsCommon {
  form: FormGroup = this.fb.group({
    labels: [[]],
    dimension: this.fb.array([]),
    crowds: this.fb.array([]),
    time: [null, Validators.required],
    resolution: [],
    filters: createEmptyFilterGroup(this.fb, 'basic_filter', true),
    custom: this.fb.group({}),
    dimensionValues: [[]],
    funnelTime: [null],
    compareType: ['dim'],
    state: [null],
    view: [ViewStyle.samples, Validators.required],
    source: ['samples'],
    samples:[[this.actor_key],Validators.required],
    table: [this.exploreService.getTableStorage(), Validators.required],
    user_limit:[1000,Validators.required],
    global_limit:[1000,Validators.required],
    sort_by:[null],
    sort_direction:['desc']
  })
  private defaultSamples : TableField[];
  private defaultActorKey: TableField;
  dimensionOptions: TTOption[] = [];
  table = this.exploreService.getTableStorage()
  formData :DetailQueryParam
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
    this.init();
    this.reset();
  }

  get actor_key(){
    return this.defaultActorKey
  }

  get defaultArr(){
    return this.defaultSamples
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
      this.defaultSamples = v.filter(i => i.samples_default)
      if (!this.queryKey && this.defaultActorKey) {
        this.form.patchValue({samples: this.defaultSamples, aggregator: {func: Func.Unique, dim: this.defaultActorKey}})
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
    return []
  }

  updateDimensionFields() {
    return this.eventFieldsService.updateDimensionFields(this.getLabels(), this.getEvents())
  }

  reset(data?: DetailQueryParam) {
    console.log("RESET", data);
    this.formData = data
    this.patchEventsForm(data?.dimension || [], this.form.get('dimension') as FormArray)
    this.patchEventsForm(data?.crowds || [], this.form.get('crowds') as FormArray)
    fixFilterFormGroup(this.fb, this.form.get('filters.filter') as FormGroup, data?.filters?.filter);
    this.form.reset(data || {
      labels: [],
      events: [],
      dimension: [],
      crowds: [],
      time: {
        start_time_window: 'day',
        end_time_window: 'day',
        start_offset: -7,
        end_offset: 0
      } as TimeOverride,
      compareType: 'dim',
      filters: {
        name: 'basic_filter',
        filter: {
          type: 'logical',
          operator: 'and',
          child_filters: [],
        }
      },
      dimensionValues: [],
      funnelTime: {
        time: 3600 * 24 * 1000,
        desc: ['Days', 1]
      },
      custom: {
        topN: 10
      },
      view: ViewStyle.samples,
      source: 'samples',
      samples: data?.samples || this.defaultArr,
      table:this.exploreService.getTableStorage(),
      user_limit:1000,
      global_limit:1000,
      sort_by:null,
      sort_direction:'desc'
    })
  }

  patchEventsForm(value: EventAnalysisField[] , formArray: FormArray) {
    this.eventFieldsService.patchEventsForm(value, formArray)
  }
}


