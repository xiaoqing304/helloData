import {Injectable} from '@angular/core';
import {FormArray, FormBuilder, FormGroup, Validators} from "@angular/forms";
import {
  createEmptyFilterGroup,
  fixFilterFormGroup,
  patchFilterForm,
  tableFieldCompareWith
} from "../../../shared/utils/form";
import {ChartFilter, FieldCategory, Filter, ViewStyle} from "../../../interface/base";
import {Location} from "@angular/common";
import {ActivatedRoute} from "@angular/router";
import {TrackServerReqService} from "../../../core/services/track-server-req.service";
import {CommonService} from "../../../core/services/common.service";
import {ExploreService} from "../../../core/services/explore.service";
import {MetaService} from "../../../core/services/meta.service";
import {EventFieldsService} from "../event-fields.service";
import {AnalyticsCommon} from "../analytics-common";
import {EventAnalysisField, FunnelAnalysisParam} from "../../../interface/query";
import {TimeOverride} from "../../../interface/cohort";
import {debounceTime, distinctUntilChanged, mergeMap, tap} from "rxjs/operators";
import {TTOption} from "../../../shared/tt-cascader/interface";
import {of} from "rxjs";
import {DashboardService} from "../../../core/services/dashboard.service";
import {NzNotificationService} from "ng-zorro-antd";
import {FormModalService} from "../../../shared/form-modal/form-modal.service";
import {CrowdService} from "../../../core/services/crowd.service";

@Injectable()
export class FunnelAnalyticsService extends AnalyticsCommon {

  form = this.fb.group({
    labels: [[]],
    dimension: this.fb.array([]),
    crowds: this.fb.array([]),
    time: [null, Validators.required],
    resolution: [],
    filters: createEmptyFilterGroup(this.fb, 'basic_filter', true),
    custom: this.fb.group({}),
    steps: this.fb.array([], this.stepValid),
    dimensionValues: [[]],
    funnelTime: [null],
    compareType: ['dim'],
    state: [null],
    view: [ViewStyle.funnel, Validators.required],
    source: ['funnel']
  })
  allUser:any = {};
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
    private crowdService: CrowdService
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

  reset(data?: FunnelAnalysisParam) {
    this.eventFieldsService.patchEventsForm(data?.dimension || [], this.form.get('dimension') as FormArray)
    this.eventFieldsService.patchEventsForm(data?.crowds || [], this.form.get('crowds') as FormArray)
    patchFilterForm(this.fb, this.form.get('steps') as FormArray, data?.steps || []);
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
      steps: [],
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
      source: 'funnel',
      view: ViewStyle.funnel
    })
    if(!data) {
       this.getCrowd()
    }
  }

  protected init() {
    super.init();
    const eventChange = this.form.get('steps').valueChanges
      .pipe(debounceTime(100))
      .pipe(distinctUntilChanged((a, b) => a?.length === b?.length && a.every((e, i) => tableFieldCompareWith(e?.child_filters?.[0]?.dim, b[i]?.child_filters?.[0]?.dim))))
      .pipe(mergeMap(() => this.updateDimensionFields()))
      .subscribe()
    const dimensionChange = this.form.get('dimension').valueChanges
      .pipe(debounceTime(100))
      .pipe(distinctUntilChanged((a, b) => a?.length === b?.length && a.every((e, i) => tableFieldCompareWith(e?.field, b[i]?.field))))
      .pipe(mergeMap(() => this.updateDimensionValues()))
      .subscribe()

    this.subs.push(eventChange, dimensionChange);
  }

  getCrowd() {
    this.crowdService.getCrowdListCache().subscribe((v = []) => {
      
      this.allUser = v.find(item => {
        return item.name === '全部登录用户' ||  item.name === '全部访问用户' 
      })

      if(this.allUser && Object.keys(this.allUser).length > 0) {
        const curCrowd:any = [{
          field: {
            ...this.allUser,
            alias: this.allUser.alias || this.allUser.name,
            category_type: -9999,
            field_type: 'crowd',
            type: 'crowd',
          },
          type: 'crowd',
          func: 'count'
        }]
        this.eventFieldsService.patchEventsForm(curCrowd, this.form.get('crowds') as FormArray)
      }
    })
  }

  getEvents(): string[] {
    return (this.form.get('steps')?.value as Filter[])
      ?.filter(i => [FieldCategory.TrackEvent, FieldCategory.CircleEvent, FieldCategory.CombineEvent].includes(i.child_filters?.[0]?.dim.category_type))
      ?.map(i => i.child_filters?.[0]?.dim.source_name?.split(',')).flat() || []
  }

  updateDimensionFields() {
    return this.eventFieldsService.updateDimensionFields(this.getLabels(), this.getEvents())
  }

  updateDimensionValues() {
    const columnId = this.form.get('dimension')?.value?.[0]?.field?.id;
    if (!columnId) {
      return of([])
    }
    return this.commonService.getFieldValueCache(this.tsr.currentApp.factTableId, columnId)
      .pipe(tap(v => {
        this.dimensionOptions = v.map(i => ({value: i.value, label: i.desc || i.value}));
      }));
  }

  stepValid(control: FormArray) {
    return !control.getRawValue().length ? {required: true} : null
  }

  createQueryParams() {
    this.setFilterState();
    return super.createQueryParams();
  }

  setFilterState() {
    const state = this.form.get('state').value || {};
    this.form.get('source').setValue('funnel');
    console.log('setFilterState', state);
    let groupFilter: ChartFilter = state.filter?.find(i => i.field === 'group');
    const filter: ChartFilter[] = state.filter?.filter(i => i.field !== 'group') || [];
    const compareType: FunnelAnalysisParam['compareType'] = this.form.get('compareType').value || 'dim'
    const dimsValue: any[] = this.form.get('dimensionValues').value || [];
    if (compareType === 'dim' && dimsValue.length) {
      const validFilterValue = groupFilter?.values?.filter(i => ['全部', ...dimsValue].includes(i)) || []
      if (validFilterValue.length) {
        groupFilter.values = validFilterValue;
      } else {
        groupFilter = {field: 'group', values: ['全部', dimsValue[0]]}
      }
    } else if (compareType === 'crowd' && this.form.get('crowds').value.length > 1) {
      const crowdsName = this.form.get('crowds').value.map((i: EventAnalysisField) => i.field.alias);
      const validFilterValue = groupFilter?.values?.filter(i => crowdsName.includes(i)) || []
      if (validFilterValue.length) {
        groupFilter.values = validFilterValue;
      } else {
        groupFilter = {field: 'group', values: crowdsName.slice(0, 2)}
      }
    } else {
      groupFilter = null;
    }
    if (groupFilter) filter.push(groupFilter)
    console.log('Filter', groupFilter);
    this.form.get('state').setValue({...state, filter})
  }
}
