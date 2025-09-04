import {AfterViewInit, Component, OnDestroy, OnInit, TemplateRef} from '@angular/core';
import {FormArray, FormBuilder, FormGroup, Validators} from '@angular/forms';
import {CommonService} from 'src/app/core/services/common.service';
import {delay, distinctUntilChanged, map, mergeMap, startWith} from 'rxjs/operators';
import {
  generateCascader,
  getCompareModalTitle,
  getMeasureFunc,
  getRelativeTimeReg,
  getResolution,
  getTimeDict,
  getTimeWindow
} from 'src/app/shared/utils/dictionary';
import {NzMessageService, NzModalService} from 'ng-zorro-antd';
import {isBlank, timestamp2Date} from 'src/app/shared/utils/unit';
import {
  addFilterForm,
  addFilterGroupForm,
  addMeasureForm,
  asciiTransform, createEmptyFilterGroup, createFilterGroup,
  drillStateCrossValidator, patchFilterForm,
  timeValidator
} from 'src/app/shared/utils/form';
import {createDateInstance} from '../../../../shared/utils/date';
import {ExploreService} from "../../../../core/services/explore.service";
import {ActivatedRoute} from "@angular/router";
import {I18nService} from "../../../../core/services/i18n.service";
import {Subscription} from "rxjs";
import {dateMoment} from "../../../../shared/tt-chart/chart/utils";
import {Filter, TableField, ViewStyle} from "../../../../interface/base";
import {ExploreFormService} from "../explore-form.service";

@Component({
  selector: 'app-explore-filter',
  templateUrl: './explore-filter.component.html',
  styleUrls: ['./explore-filter.component.less']
})
export class ExploreFilterComponent implements OnInit, AfterViewInit, OnDestroy {
  constructor(
    private fb: FormBuilder,
    private cs: CommonService,
    private exploreFormService: ExploreFormService,
    private mds: NzModalService,
    private msg: NzMessageService,
    private exploreService: ExploreService,
    private activatedRoute: ActivatedRoute,
    private i18nService: I18nService
  ) {
    activatedRoute.url.subscribe(v => {
      const viewStyle = this.curViewStyle()
      if (this.form && this.form.get('view').value !== viewStyle) {
        this.form.get('view').setValue(viewStyle);
      }
    });
  }

  subs: Subscription[] = [];
  ViewStyle = ViewStyle
  form = this.fb.group({
    table: [this.exploreService.getTableStorage(), Validators.required],
    view: [this.curViewStyle(), Validators.required],
    drill_state: this.fb.group({
      cache: [true],
      sample: [true],
      accumulate_by_granularity: [false],
      start: [{
        desc: timestamp2Date(new Date(new Date().setHours(0, 0, 0, 0)).getTime() - 1000 * 60 * 60 * 24, 'yyyy-MM-dd HH:mm:ss'),
        time: new Date(new Date().setHours(0, 0, 0, 0)).getTime() - 1000 * 60 * 60 * 24
      }, [Validators.required, timeValidator]],
      end: [{
        desc: timestamp2Date(new Date(new Date().setHours(0, 0, 0, 0)).getTime(), 'yyyy-MM-dd HH:mm:ss'),
        time: new Date(new Date().setHours(0, 0, 0, 0)).getTime()
      }, [Validators.required, timeValidator]],
      time_window: [['auto'], Validators.required],
      granularity: [['auto'], Validators.required],
      time_compare: [null],
      show_time_compare: [false],
      show_group_by: [true],
      basic_group: createEmptyFilterGroup(this.fb, 'basic_group'),
      time_key: {},
      actor_key: {},
      table_info: {},
    }, {validators: drillStateCrossValidator}),
    client_qid: ['', Validators.required],
  });

  /** dataset数据源 */
  dataset = this.cs.getDatasetCache();

  /** 时间窗口 */
  timeWindow = generateCascader(getTimeWindow());
  resolution = generateCascader(getResolution());

  /** compare */
  timeCompare = [];

  /** 联动 */
  showTimeCompare = this.form.get('drill_state.show_time_compare');
  valueBeforeChangeView = null;


  get currentExploreType() {
    return location.pathname.match(/\/explore\/(\w+)/)?.[1];
  }

  get pageTitle() {
    switch (location.pathname) {
      case '/analysis/explore/event':
        return this.i18nText('menu.Explore')
      case '/analysis/explore/samples':
        return this.i18nText('menu.Samples')
      case '/analysis/explore/distribution':
        return this.i18nText('menu.Distribution')
      case '/analysis/explore/path':
        return this.i18nText('menu.Path')
      case '/analysis/explore/funnel':
        return this.i18nText('menu.Funnel')
      case '/analysis/explore/retention':
        return this.i18nText('menu.Retention')
      case '/analysis/explore/ab':
        return this.i18nText('menu.AB')
    }
  }

  get disableTimeCompare() {
    return [ViewStyle.samples, ViewStyle.path, ViewStyle.retention_tendency, ViewStyle.retention_matrix].includes(this.form.get('view').value)
  }

  ngOnInit() {
    this.subs.push(
      this.exploreFormService.onPatchValue.subscribe(v => {
        this.timeCompare = [...this.timeCompare, v.drill_state.time_compare]
          .filter((item, i, arr) => item && arr.findIndex(ii => ii.desc === item.desc) === i)
      })
    );
    this.exploreFormService.registerForm(this.form);
  }

  ngAfterViewInit(): void {
  }

  ngOnDestroy() {
    this.subs.forEach(s => s.unsubscribe())
  }

  onTimeCompareClick() {
    this.showTimeCompare.setValue(true);
    while (this.form.get('drill_state.aggregators')?.value.length > 1) {
      (this.form.get('drill_state.aggregators') as FormArray).removeAt(this.form.get('drill_state.aggregators').value.length - 1);
    }
    this.form.get('drill_state.filter_type').setValue('basic');
    while (this.form.get('drill_state.filter_group').value.length > 1) {
      (this.form.get('drill_state.filter_group') as FormArray).removeAt(this.form.get('drill_state.filter_group').value.length - 1);
    }
  }

  compareFn(c1: { desc: string, time: number }, c2: { desc: string, time: number }): boolean {
    return c1 && c2 ? c1.desc === c2.desc : c1 === c2;
  }

  onSelectOpenChange(isOpen: boolean) {
    if (isOpen) {
      this.valueBeforeChangeView = this.form.value;
    }
  }

  getJsonField(obj:string,field:string){
    return JSON.parse(obj)[field]
  }

  dateSetDateRange(extInfo) {
    try {
      const obj = JSON.parse(extInfo)
      return obj.start_time + (obj.end_time ? ' ~ ' + obj.end_time : '至今');
    } catch (e) {
      return null
    }
  }

  curViewStyle () {
    switch (this.currentExploreType) {
      case 'samples':
        return ViewStyle.samples;
      case 'retention':
        return ViewStyle.retention_tendency;
      case 'distribution':
        return ViewStyle.distribution
      case 'path':
        return ViewStyle.path;
      case 'funnel':
        return ViewStyle.funnel;
      case 'event':
      default:
        return ViewStyle.time;
    }
  }

  i18nText(key) {
    return this.i18nService.getText(key)
  }

  timeChange() {
    const start = this.form.get('drill_state.start').value?.time;
    const end =  this.form.get('drill_state.end').value?.time;
    const timeWindow =  this.form.get('drill_state.retention_param').value?.end_action_time_window;
    if (timeWindow === 'day' && (dateMoment(start).get('hour') || dateMoment(end).get('hour'))) {
      this.mds.confirm({
        nzTitle: '是否要查询按小时的留存',
        nzOnOk: () => {
          this.form.get('drill_state.retention_param').patchValue({end_action_time_window: 'hour'})
        }
      })
    }
  }
}
