import {Injectable} from '@angular/core';
import {AnalyticsCommon} from "../analytics-common";
import {FormArray, FormBuilder, FormGroup, Validators} from "@angular/forms";
import {Location} from "@angular/common";
import {ActivatedRoute} from "@angular/router";
import {TrackServerReqService} from "../../../core/services/track-server-req.service";
import {CommonService} from "../../../core/services/common.service";
import {ExploreService} from "../../../core/services/explore.service";
import {MetaService} from "../../../core/services/meta.service";
import {EventFieldsService} from "../event-fields.service";
import {DashboardService} from "../../../core/services/dashboard.service";
import {NzNotificationService} from "ng-zorro-antd";
import {FormModalService} from "../../../shared/form-modal/form-modal.service";
import {createEmptyFilterGroup, fixFilterFormGroup, tableFieldCompareWith} from "../../../shared/utils/form";
import {FieldCategory, Func, TableField, ViewStyle} from "../../../interface/base";
import {EventAnalysisField, PathAnalysisParam} from "../../../interface/query";
import {TimeOverride} from "../../../interface/cohort";
import { CrowdService } from 'src/app/core/services/crowd.service';
import { debounceTime, distinctUntilChanged, mergeMap, tap } from 'rxjs/operators';
import { of } from 'rxjs';
import { TTOption } from 'src/app/shared/tt-cascader/interface';

@Injectable()
export class PathAnalyticsService extends AnalyticsCommon {
  form: FormGroup = this.fb.group({
    labels: [[]],
    events: this.fb.array([], Validators.required),
    dimension: this.fb.array([]),
    crowds: this.fb.array([],Validators.required),
    time: [null, Validators.required],
    resolution: [],
    filters: createEmptyFilterGroup(this.fb, 'basic_filter', true),
    custom: [],
    group_by:[[]],
    source: ['path'],
    state: [null],
    view: [ViewStyle.path, Validators.required],
    direct: ['forward'],
    forward: [1],
    backward: [1],
    top: [10],
    limit: [10],
    mergeSame: [true],
    timeWindow: [3600 * 24 * 1000]
  })
  private defaultActorKey: TableField;
  private defaultGroupBy : TableField[];
  dimensionOptions: TTOption[] = [];
  allUser:any = {};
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
      fb,
      location,
      activatedRoute,
      tsr,
      commonService,
      exploreService,
      metaService,
      eventFieldsService,
      dashboardService,
      nzNotificationService,
      formModalService,
    )
    this.init()
    this.reset()

  }

  get defaultArr(){
    return this.defaultGroupBy
  }

  protected init() {
    super.init();

    const dimensionChange = this.form.get('dimension').valueChanges
      .pipe(debounceTime(100))
      .pipe(distinctUntilChanged((a, b) => a?.length === b?.length && a.every((e, i) => tableFieldCompareWith(e?.field, b[i]?.field))))
      .pipe(mergeMap(() => this.updateDimensionValues()))
      .subscribe(v => this.checkChangeView())

    const crowdsChange = this.form.get('crowds').valueChanges.subscribe(v => this.checkChangeView())
    this.commonService.getDimensionCache({table_id: String(this.tsr.currentApp.factTableId)}).subscribe(v => {
      this.defaultActorKey = v.find(i => i.actor_key);
      this.defaultActorKey = v.find(i => i.actor_key);
      this.defaultGroupBy = v.filter(i => i.source_name === 'event_name') || []
        if (!this.queryKey && this.defaultActorKey) {
          this.form.patchValue({aggregator: {func: Func.Unique, dim: this.defaultActorKey}})
        }
        this.form.patchValue({group_by:this.defaultGroupBy})
    })

    this.subs.push(dimensionChange, crowdsChange);
  }

  checkChangeView() {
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


  reset(data?: PathAnalysisParam) {
    this.patchEventsForm(data?.events || [], this.form.get('events') as FormArray)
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
        start_offset: -1,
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
      custom: {},
      direct: 'forward',
      group_by:this.defaultArr,
      forward: 1,
      backward: 1,
      top: 10,
      limit: 10,
      mergeSame: true,
      timeWindow: 3600 * 24 * 1000,
      source: 'path',
      view: ViewStyle.path
    })
    if(!data) {
      this.getCrowd()
   }
  }

  patchEventsForm(value: EventAnalysisField[], formArray: FormArray) {
    this.eventFieldsService.patchEventsForm(value, formArray)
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
}
