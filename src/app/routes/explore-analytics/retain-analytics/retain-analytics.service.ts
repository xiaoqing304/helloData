import {Injectable} from '@angular/core';
import {FormArray, FormBuilder, FormGroup, Validators} from "@angular/forms";
import {
  createEmptyFilterGroup,
  fixFilterFormGroup,
  patchFilterForm,
  tableFieldCompareWith
} from "../../../shared/utils/form";
import {ChartFilter, ChartState, FieldCategory, Filter, ViewStyle} from "../../../interface/base";
import {Location} from "@angular/common";
import {ActivatedRoute} from "@angular/router";
import {TrackServerReqService} from "../../../core/services/track-server-req.service";
import {CommonService} from "../../../core/services/common.service";
import {ExploreService, Tab} from "../../../core/services/explore.service";
import {MetaService} from "../../../core/services/meta.service";
import {EventFieldsService} from "../event-fields.service";
import {AnalyticsCommon} from "../analytics-common";
import {EventAnalysisField, RetainAnalysisParam} from "../../../interface/query";
import {TimeOverride} from "../../../interface/cohort";
import {debounceTime, distinctUntilChanged, filter, mergeMap, tap} from "rxjs/operators";
import {TTOption} from "../../../shared/tt-cascader/interface";
import {of} from "rxjs";
import {DashboardService} from 'src/app/core/services/dashboard.service';
import {NzNotificationService} from 'ng-zorro-antd';
import {FormModalService} from 'src/app/shared/form-modal/form-modal.service';
import {ChartResponseData, LoadState} from 'src/app/interface/response';
import {getTimeZh, isBlank} from 'src/app/shared/utils/dictionary';
import {DataSource, FormatPosition} from 'src/app/shared/tt-chart/chart';
import {formatNumber} from "../../../shared/utils/unit";
import {dateMoment} from 'src/app/shared/tt-chart/chart/utils';
import {transformToRetentionLine} from "../../../shared/utils/dataTransform";
import {equalObj} from "../../../shared/utils/generator";
import {getAbsoluteMoment} from "../../../shared/time-override-picker/common";
import {transposeDataSourceByField} from "../../../shared/utils/preprocess";

@Injectable()
export class RetainAnalyticsService extends AnalyticsCommon {
  checked = [];
  form = this.fb.group({
    retainValue: ['day'],
    labels: [[]],
    dimension: this.fb.array([]),
    crowds: this.fb.array([]),
    time: [null, Validators.required],
    resolution: [],
    filters: createEmptyFilterGroup(this.fb, 'basic_filter', true),
    custom: this.fb.group({
      showTimeCompare: [false],
      timeCompare: [{time: -1000 * 3600 * 24, desc: '1 day before'}],
      cumulative: [false]
    }),
    startEvent: this.fb.array([]),
    endEvent: this.fb.array([]),
    compareEvent: this.fb.array([]),
    dimensionValues: [[]],
    retainTime: [null],
    compareType: ['dim'],
    state: [null],
    view: [ViewStyle.retention_tendency, Validators.required],
    source: ['retain'],
    end_action_offset: [1],
    end_action_time_window: ['day'],
  })
  trendData: Tab;
  tableData: Tab;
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
    // @ts-ignore
    console.log(window.$f = this.form);
  }

  reset(data?: RetainAnalysisParam) {
    this.eventFieldsService.patchEventsForm(data?.dimension || [], this.form.get('dimension') as FormArray)
    this.eventFieldsService.patchEventsForm(data?.crowds || [], this.form.get('crowds') as FormArray)
    patchFilterForm(this.fb, this.form.get('startEvent') as FormArray, data?.startEvent || []);
    patchFilterForm(this.fb, this.form.get('endEvent') as FormArray, data?.endEvent || []);
    patchFilterForm(this.fb, this.form.get('compareEvent') as FormArray, data?.compareEvent || []);
    fixFilterFormGroup(this.fb, this.form.get('filters.filter') as FormGroup, data?.filters?.filter);
    this.form.reset(data || {
      labels: [],
      events: [],
      dimension: [],
      retainValue: 'day',
      crowds: [],
      time: {
        start_time_window: 'day',
        end_time_window: 'day',
        start_offset: -7,
        end_offset: 0
      } as TimeOverride,
      startEvent: [],
      compareEvent: [],
      endEvent: [],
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
      retainTime: {
        time: 3600 * 24 * 1000,
        desc: ['Days', 1]
      },
      custom: {
        topN: 10
      },
      source: 'retain',
      view: ViewStyle.retention_matrix,
      end_action_offset: 1,
      end_action_time_window: 'day',
      state: {
        checked: [{time: dateMoment().subtract(6, 'day').startOf('day').valueOf()}]
      }
    })
  }

  protected init() {
    super.init();
    const eventChange = this.form.get('startEvent').valueChanges
      .pipe(debounceTime(100))
      .pipe(distinctUntilChanged((a, b) => a?.length === b?.length && a.every((e, i) => tableFieldCompareWith(e?.child_filters?.[0]?.dim, b[i]?.child_filters?.[0]?.dim))))
      .pipe(mergeMap(() => this.updateDimensionFields('startEvent')))
      .subscribe()

    const eventEndChange = this.form.get('endEvent').valueChanges
      .pipe(debounceTime(100))
      .pipe(distinctUntilChanged((a, b) => a?.length === b?.length && a.every((e, i) => tableFieldCompareWith(e?.child_filters?.[0]?.dim, b[i]?.child_filters?.[0]?.dim))))
      .pipe(mergeMap(() => this.updateDimensionFields('endEvent')))
      .subscribe()

    const compareChange = this.form.get('compareEvent').valueChanges
      .pipe(debounceTime(100))
      .pipe(distinctUntilChanged((a, b) => a?.length === b?.length && a.every((e, i) => tableFieldCompareWith(e?.child_filters?.[0]?.dim, b[i]?.child_filters?.[0]?.dim))))
      .pipe(mergeMap(() => this.updateDimensionFields('compareEvent')))
      .subscribe()
    // .subscribe(v => console.log('%c CompareEvChange ', 'color: orange;font-weight: bolder;border: 1px solid'))

    const dimensionChange = this.form.get('dimension').valueChanges
      .pipe(debounceTime(100))
      .pipe(distinctUntilChanged((a, b) => a?.length === b?.length && a.every((e, i) => tableFieldCompareWith(e?.field, b[i]?.field))))
      .pipe(mergeMap(() => this.updateDimensionValues()))
      .subscribe()

    const timeChange = this.form.get('time').valueChanges
      .pipe(distinctUntilChanged((a, b) => equalObj(a, b)), filter((_, i) => i > 0))
      .subscribe(v => this.updateState())

    this.subs.push(eventChange, eventEndChange, dimensionChange, compareChange, timeChange);
  }

  getEvents(): string[] {
    return (this.form.get('startEvent')?.value as Filter[])
      ?.filter(i => [FieldCategory.TrackEvent, FieldCategory.CombineEvent].includes(i.child_filters?.[0]?.dim.category_type))
      ?.map(i => i.child_filters?.[0]?.dim.source_name?.split(',')).flat() || []
  }

  getEndEvents(): string[] {
    return (this.form.get('endEvent')?.value as Filter[])
      ?.filter(i => [FieldCategory.TrackEvent, FieldCategory.CombineEvent].includes(i.child_filters?.[0]?.dim.category_type))
      ?.map(i => i.child_filters?.[0]?.dim.source_name?.split(',')).flat() || []
  }

  getComperaEvents(): string[] {
    return (this.form.get('compareEvent')?.value as Filter[])
      ?.filter(i => [FieldCategory.TrackEvent, FieldCategory.CombineEvent].includes(i.child_filters?.[0]?.dim.category_type))
      ?.map(i => i.child_filters?.[0]?.dim.source_name?.split(',')).flat() || []
  }

  updateDimensionFields(flag) {
    return this.eventFieldsService.updateDimensionFields(this.getLabels(), flag === 'startEvent' ? this.getEvents() : flag === 'endEvent' ? this.getEndEvents() : this.getComperaEvents())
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
    // this.setFilterState();
    return super.createQueryParams();
  }

  get compareType() {
    return this.form.get('compareType').value as RetainAnalysisParam['compareType'];
  }

  get hasCompare() {
    switch (this.compareType) {
      case 'dim':
        return this.form.get('dimension').value?.length && this.form.get('dimensionValues').value?.length > 0
      case "crowd":
        return (this.form.get('crowds') as FormArray).length > 1;
      case "behavior":
        return (this.form.get('compareEvent') as FormArray).length > 1;
    }
  }

  getCompareNames() {
    switch (this.compareType) {
      case 'dim':
        return ['全部'].concat(this.form.get('dimensionValues').value.map(v => this.dimensionOptions?.find(i => i.value === v)?.label || v));
      case "crowd":
        return this.form.get('crowds').value.map(i => i.field.alias);
      case "behavior":
        return this.form.get('compareEvent').value.map((i, d) => `${d + 1}.${i.child_filters[0].dim.alias}`);
    }
  }

  updateState() {
    const retType = this.form.get('retainValue').value;
    const {start, end} = getAbsoluteMoment(this.form.get('time').value)
    const time = start.add(1, retType).startOf(retType).valueOf();
    const state: ChartState = {}
    if (this.hasCompare) {
      const groups = this.getCompareNames();
      state.checked = groups.map(i => ({time, group: i}))
      state.collapsed = groups.map(group => ({group}))
    } else {
      state.checked = [{time}]
    }
    this.form.get('state').setValue(state);
  }

  pin(newChart?: boolean, isTrend?: boolean) {
    const {formData} = this.chartData;
    const param = formData.EAP = this.form.getRawValue() as RetainAnalysisParam;
    if (isTrend) {
      param.state = {...param.state, isRetainTrend: true};
    }
    super.pin(newChart);
  }

  updateTrendData() {
    this.chartData.formData.EAP = {...this.chartData.formData.EAP, state: {...this.chartData.formData.EAP.state, isRetainTrend: false}};
    if (this.form.get('view').value === ViewStyle.retention_matrix) {
      this.trendData = this.copyData(transformToRetentionLine(this.chartData.chartOriginData.dataSource, this.chartData.formData?.EAP?.state, this.chartData.queryParam?.drill_state?.end?.time));
    } else {
      const {end_action_offset, end_action_time_window} = this.chartData.formData.EAP as RetainAnalysisParam;
      const unit = getTimeZh()[end_action_time_window.replace(/\w/, $ => $.toUpperCase())];
      const dataSource = {...this.chartData.chartOriginData.dataSource} as DataSource;
      dataSource.columns = dataSource.columns.map(i => i.dataType === 'Date' ? ({
        ...i,
        labelFormat: (v) => dateMoment(v).format('MM/DD ddd')
      }) : i);
      const tb = transposeDataSourceByField(dataSource, 'time', (key, record, target) => {
        target[key] = isNaN(target[key]) ? 0 : target[key];
        target[`start_${key}`] = record.start || 0
        target[`end_${key}`] = record.end || 0
      });
      tb.columns.forEach(i => {
        if (i.dataType === 'Linear') {
          i.labelFormat = (v, pos, record) => {
            switch (pos) {
              case 'table':
                return `${formatNumber(v * 100 || 0)}%\n${formatNumber(record['end_' + i.name] || 0)}`;
              case 'tooltip':
                const d = dateMoment(i.name).add(record.timeCompare || 0);
                // @ts-ignore
                return `${d.format('YYYY/MM/DD ddd')}，${formatNumber(record['start_' + i.name] || 0)}个满足其实行为的用户，其中${formatNumber(record['end_' + i.name] || 0)}个在第${end_action_offset}${unit}(${d.clone().add(end_action_offset, end_action_time_window).format('MM/DD ddd')})完成了留存行为，留存率为${formatNumber(v * 100 || 0)}%`;
              default:
                return v;
            }
          }
        }
      })
      tb.showTableTooltip = true;
      this.tableData = this.copyData(tb);
    }
  }

  private copyData(data: DataSource): Tab {
    return {
      ...this.chartData,
      chartOriginData: {
        ...this.chartData.chartOriginData,
        dataSource: data
      }
    }
  }

  updateData(v: ChartResponseData) {
    super.updateData(v)
    if (v.status === 'success') {
      this.updateTrendData();
    }
  }

}
