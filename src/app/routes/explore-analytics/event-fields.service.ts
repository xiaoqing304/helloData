import {Injectable, OnDestroy} from '@angular/core';
import {BehaviorSubject, forkJoin, Observable, Subscription} from "rxjs";
import {TableField} from "../../interface/base";
import {BusinessLabel} from "../../interface/track-meta";
import {mergeMap, shareReplay, tap} from "rxjs/operators";
import {EventAnalysisField, EventAnalysisFieldFunc} from "../../interface/query";
import {TrackServerReqService} from "../../core/services/track-server-req.service";
import {CommonService} from "../../core/services/common.service";
import {ExploreService} from "../../core/services/explore.service";
import {MetaService} from "../../core/services/meta.service";
import {CrowdService} from "../../core/services/crowd.service";
import {FormArray, FormBuilder, FormGroup} from "@angular/forms";
import {createFilterForm, fixFilterFormGroup, patchFilterForm} from "../../shared/utils/form";

interface ECache {
  event: BehaviorSubject<TableField[]>;
  dimension: BehaviorSubject<TableField[]>;
  crowds: BehaviorSubject<TableField[]>;
  labels: BehaviorSubject<BusinessLabel[]>;
}

@Injectable()
export class EventFieldsService implements OnDestroy {

  private fieldsCache: ECache = {
    event: new BehaviorSubject<TableField[]>([]),
    dimension: new BehaviorSubject<TableField[]>([]),
    crowds: new BehaviorSubject<TableField[]>([]),
    labels: new BehaviorSubject<BusinessLabel[]>([]),
  };
  private subs: Subscription[] = [];

  constructor(
    private fb: FormBuilder,
    private tsr: TrackServerReqService,
    private commonService: CommonService,
    private exploreService: ExploreService,
    private metaService: MetaService,
    private crowdService: CrowdService,
  ) {
    this.subs.push(
      this.tsr.appChange
        .pipe(mergeMap(v => forkJoin([
          this.updateCrowdFieldsList(),
          this.tsr.getBusinessLabels(true).pipe(tap(v => this.fieldsCache.labels.next(v)))
        ]))).subscribe()
    )
  }

  get appId() {
    return this.tsr.currentApp.projectId;
  }

  ngOnDestroy() {
    this.clearCache();
    while (this.subs.length) {
      this.subs.shift().unsubscribe();
    }
  }

  clearCache() {
    Object.keys(this.fieldsCache).forEach(k => {
      this.fieldsCache[k].complete();
      this.fieldsCache[k] = new BehaviorSubject([]);
    })
  }

  getEventFields() {
    return this.fieldsCache.event.asObservable();
  }

  getDimensionFields() {
    return this.fieldsCache.dimension.asObservable();
  }

  getCrowdList() {
    return this.fieldsCache.crowds.asObservable();
  }

  getBusinessLabelList() {
    return this.fieldsCache.labels.asObservable();
  }

  private fieldsReqCache

  updateFields(labels: string[], events: string[]) {
    console.log("Update")
    if (!this.fieldsReqCache) {
      this.fieldsReqCache = forkJoin([
        this.updateEventFields(labels),
        this.updateDimensionFields(labels, events),
      ]).pipe(tap(v => this.fieldsReqCache = null)).pipe(shareReplay(1))
    }
    return this.fieldsReqCache
  }

  updateEventFields(labels: string[]) {
    return this.commonService.getTableFields(this.appId, labels, ["predefine_filter", "custom_metric", "ratio_metric"])
      .pipe(tap(v => this.fieldsCache.event.next(v)))
  }

  private updateDimsSub: Observable<TableField[]>;

  updateDimensionFields(labels: string[], events: string[]) {
    if (!this.updateDimsSub) {
      this.updateDimsSub = this.commonService.getTableFields(this.appId, labels, ["original_column", 'lookup_column'], events)
        .pipe(tap(v => {
          this.fieldsCache.dimension.next(v);
          this.updateDimsSub = null;
        }, _ => this.updateDimsSub = null))
        .pipe(shareReplay(1))
    }
    return this.updateDimsSub;
  }

  updateCrowdFieldsList() {
    return this.crowdService.getCrowdListCache()
      .pipe(tap(v => this.fieldsCache.crowds.next(
          v.filter(i => i.status === "available")
            .map(i => ({
              ...i,
              alias: i.name,
              id: i.id,
              owner: i.creator,
              category_type: -9999,
              field_type: 'crowd',
              type: 'crowd',
            } as TableField))
        )
      ))
  }

  patchEventsForm(value: EventAnalysisField[], formArray: FormArray) {
    value = value || [];
    while (value.length !== formArray.length) {
      if (formArray.length > value.length) {
        formArray.removeAt(formArray.length - 1)
      } else {
        this.addEventFieldItem(formArray, value[formArray.length])
      }
    }
    formArray.patchValue(value);
  }

  addEventFieldItem(formArray?: FormArray, value?: Partial<EventAnalysisField>) {
    const groupCfg: any = {
      field: [value?.field || null],
      type: [value?.type || 'event'],
      func: [value?.func || EventAnalysisFieldFunc.次],
    }
    let filter: FormGroup;
    if (value?.filter) {
      filter = createFilterForm(this.fb);
      fixFilterFormGroup(this.fb, filter, value.filter);
      groupCfg.filter = filter
    }
    formArray.push(this.fb.group(groupCfg))
  }
}
