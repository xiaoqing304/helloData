import { Location } from '@angular/common';
import { Injectable } from '@angular/core';
import { FormArray, FormBuilder, FormControl, FormGroup, Validators } from '@angular/forms';
import { ActivatedRoute } from '@angular/router';
import { NzNotificationService } from 'ng-zorro-antd';
import { of } from 'rxjs';
import { debounceTime, distinctUntilChanged, mergeMap, tap } from 'rxjs/operators';
import { CommonService } from 'src/app/core/services/common.service';
import { DashboardService } from 'src/app/core/services/dashboard.service';
import { ExploreService } from 'src/app/core/services/explore.service';
import { MetaService } from 'src/app/core/services/meta.service';
import { TrackServerReqService } from 'src/app/core/services/track-server-req.service';
import { Func, TableField, ViewStyle } from 'src/app/interface/base';
import { TimeOverride } from 'src/app/interface/cohort';
import {  EventAnalysisField, IntervalAnalysisParam } from 'src/app/interface/query';
import { FormModalService } from 'src/app/shared/form-modal/form-modal.service';
import { TTOption } from 'src/app/shared/tt-cascader/interface';
import { aggregatorDimValidator, createEmptyFilterGroup, fixFilterFormGroup, patchFilterForm, tableFieldCompareWith } from 'src/app/shared/utils/form';
import { AnalyticsCommon } from '../analytics-common';
import { EventFieldsService } from '../event-fields.service';

@Injectable()
export class IntervalAnalyticsService  extends AnalyticsCommon {

  form = this.fb.group({
    labels: [[]],
    dimension: this.fb.array([]),
    crowds: this.fb.array([]),
    time: [null, Validators.required],
    compareType: ['dim'],
    resolution: [],
    filters: createEmptyFilterGroup(this.fb, 'basic_filter', true),
    state:[null],
    startEvent: this.fb.array([]),
    endEvent: this.fb.array([]),
    custom: this.fb.group({
      showResolution: [false],
      showTimeCompare: [false],
      timeCompare: [{time: -1000 * 3600 * 24, desc: '1 day before'}],
      topN: [10]
    }),
    dimensionValues: [[]],
    aggregator: this.fb.group({
      func: [Func.Unique, Validators.required],
      dim: [null, aggregatorDimValidator]
    }),
    max: [95, boxValid],
    min: [5, boxValid],
    low: [25, boxValid],
    high: [75, boxValid],
    middle: [50, boxValid],
    avg: [false],
    percentNum: [95, timeValid],
    view: [ViewStyle.box, Validators.required],
    source: ['interval'],
  })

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

  reset(data?: IntervalAnalysisParam) {
    console.log("RESET", data);
    patchFilterForm(this.fb, this.form.get('startEvent') as FormArray, data?.startEvent || []);
    patchFilterForm(this.fb, this.form.get('endEvent') as FormArray, data?.endEvent || []);
    this.patchEventsForm(data?.dimension || [], this.form.get('dimension') as FormArray)
    this.patchEventsForm(data?.crowds || [], this.form.get('crowds') as FormArray)
    fixFilterFormGroup(this.fb, this.form.get('filters.filter') as FormGroup, data?.filters?.filter);
    this.form.reset(data || {
      labels: [],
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
      startEvent: this.fb.array([]),
      endEvent: this.fb.array([]),
      custom: {
        topN: 10
      },
      dimensionValues: [],
      aggregator: {
        func: Func.Unique,
        dim: {}
      },
      max: 95,
      min: 5,
      low: 25,
      high: 75,
      middle: 50,
      avg: false,
      showRate: false,
      percentNum: 95,
      view: ViewStyle.box,
      source: 'interval',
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

