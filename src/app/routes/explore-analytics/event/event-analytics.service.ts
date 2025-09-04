import {Injectable} from '@angular/core';
import {FormArray, FormBuilder, FormGroup, Validators} from "@angular/forms";
import {ActivatedRoute} from "@angular/router";
import {TrackServerReqService} from "../../../core/services/track-server-req.service";
import {debounceTime, distinctUntilChanged, mergeMap} from "rxjs/operators";
import {CommonService} from "../../../core/services/common.service";
import {FieldCategory} from "../../../interface/base";
import {TimeOverride} from "../../../interface/cohort";
import {createEmptyFilterGroup, fixFilterFormGroup, tableFieldCompareWith} from "../../../shared/utils/form";
import {EventAnalysisField, EventAnalysisParam,} from "../../../interface/query";
import {MetaService} from "../../../core/services/meta.service";
import {ExploreService} from "../../../core/services/explore.service";
import {Location} from "@angular/common";
import {EventFieldsService} from "../event-fields.service";
import {AnalyticsCommon} from "../analytics-common";
import {DashboardService} from "../../../core/services/dashboard.service";
import {NzNotificationService} from "ng-zorro-antd";
import {FormModalService} from "../../../shared/form-modal/form-modal.service";


@Injectable()
export class EventAnalyticsService extends AnalyticsCommon {
  form: FormGroup = this.fb.group({
    labels: [[]],
    events: this.fb.array([], Validators.required),
    dimension: this.fb.array([]),
    crowds: this.fb.array([]),
    time: [null, Validators.required],
    resolution: [],
    filters: createEmptyFilterGroup(this.fb, 'basic_filter', true),
    custom: this.fb.group({
      showResolution: [false],
      showTimeCompare: [false],
      timeCompare: [{time: -1000 * 3600 * 24, desc: '1 day before'}],
      topN: [10],
      hideOthers: [false],
      cumulative: [false]
    }),
    source: ['event'],
    state: [null],
    view: ['line', Validators.required],
  })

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

  get timezone(){
    return this.tsr.currentApp.defaultTimeZone
  }

  protected init() {
    super.init();
    const eventChange = this.form.get('events').valueChanges
      .pipe(debounceTime(100))
      .pipe(distinctUntilChanged((a, b) => a?.length === b?.length && a.every((e, i) => tableFieldCompareWith(e?.field, b[i]?.field))))
      .pipe(mergeMap(() => this.updateDimensionFields()))
      .subscribe()

    this.subs.push(eventChange);
  }

  getEvents(): string[] {
    return (this.form.get('events').value as EventAnalysisField[])
      ?.filter(i => [FieldCategory.TrackEvent, FieldCategory.CircleEvent, FieldCategory.CombineEvent].includes(i.field?.category_type))
      .map(i => i.field.source_name?.split(',')).flat().filter(i => i) || [];
  }

  updateDimensionFields() {
    return this.eventFieldsService.updateDimensionFields(this.getLabels(), this.getEvents())
  }

  reset(data?: EventAnalysisParam) {
    console.log("RESET", data);
    this.patchEventsForm(data?.events || [], this.form.get('events') as FormArray)
    this.patchEventsForm(data?.dimension || [], this.form.get('dimension') as FormArray)
    this.patchEventsForm(data?.crowds || [], this.form.get('crowds') as FormArray)
    this.form.patchValue({timezone:this.timezone})
    fixFilterFormGroup(this.fb, this.form.get('filters.filter') as FormGroup, data?.filters?.filter, true);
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
      resolution: 1000 * 3600 * 24,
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
        topN: 10,
        hideOthers: false
      },
      source: 'event',
      view: 'line',
    }) 
  }

  patchEventsForm(value: EventAnalysisField[], formArray: FormArray) {
    this.eventFieldsService.patchEventsForm(value, formArray)
  }
}
