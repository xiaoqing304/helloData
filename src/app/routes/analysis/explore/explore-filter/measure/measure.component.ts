import {AfterViewInit, Component, EventEmitter, Input, OnDestroy, OnInit, Output} from '@angular/core';
import {FormArray, FormBuilder, FormGroup, Validators} from '@angular/forms';
import {CommonService} from 'src/app/core/services/common.service';
import {distinctUntilChanged, startWith, switchMap} from 'rxjs/operators';
import {
  getDimensionType,
  getMeasureFunc,
  getMeasureFuncDict,
  isWindowMetric
} from 'src/app/shared/utils/dictionary';
import {isBlank, isNumberType} from 'src/app/shared/utils/unit';
import {
  addMeasureForm,
  measureFormValidator,
  getNameZh,
  getUsage,
  measureDimsRequired
} from 'src/app/shared/utils/form';
import {Subscription} from "rxjs";
import {FormModalService} from "../../../../../shared/form-modal/form-modal.service";
import {TtI18nBase} from "../../../../../shared/i18n/tt-i18n.base";
import {I18nService} from "../../../../../core/services/i18n.service";
import {TableField, ViewStyle} from "../../../../../interface/base";

const initialOptions = getMeasureFunc(true).filter(x => x.alias !== 'Activity')

@Component({
  selector: 'app-measure',
  templateUrl: './measure.component.html',
  styleUrls: ['./measure.component.less']
})
export class MeasureComponent extends TtI18nBase implements OnInit, AfterViewInit, OnDestroy {

  @Input() group: FormGroup;
  @Input() disableAddMeasure: boolean;
  @Input() disableDim: boolean;
  @Input() filterRules: (item: TableField, position: 'DIM' | 'FUNC') => boolean = () => true;

  constructor(
    private fb: FormBuilder,
    private cms: CommonService,
    protected i18nService: I18nService
  ) {
    super(i18nService)
  }

  aggregators: FormArray;
  subscriptions: Subscription[] = [];
  dimension: TableField[] = [];

  /** measure */
  measureFunc = [...initialOptions];

  /** 联动 */
  showTimeCompare = null;
  filterType = null;

  ngOnInit() {
    const aggregators = this.group.get('drill_state.aggregators')
    if (aggregators) {
      this.aggregators = <FormArray>aggregators
    } else {
      this.aggregators = this.fb.array([])
      this.aggregators.push(
        this.fb.group({
          func: [this.measureFunc[0], Validators.required],
          dim: [null, measureDimsRequired],
          aggregator_title: [null],
        }));
      (this.group.get('drill_state') as FormGroup).setControl('aggregators', this.aggregators);
      this.aggregators.setParent((this.group.get('drill_state') as FormGroup));
    }
    this.subscribeTableChange();
    this.watchCacheUpdate();
  }

  ngAfterViewInit(): void {
    this.showTimeCompare = this.group.get('drill_state.show_time_compare');
    this.filterType = this.group.get('drill_state.filter_type');
  }

  ngOnDestroy(): void {
    this.subscriptions.forEach(i => i.unsubscribe());
  }

  watchCacheUpdate () {
    this.subscriptions.push(
      this.cms.cacheUpdate$.subscribe(id => {
        if (!id || this.group.get('table').value == id) {
          this.cms.getDimensionCache({ table_id: String(this.group.get('table').value) }).subscribe(v => {
            this.dimension = v;
            this.updateMeasureList();
          })
        }
      })
    )
  }

  subscribeTableChange () {
    /**  数据源变动 */
    this.subscriptions.push(
      this.group.get('table').valueChanges.pipe(
        startWith(this.group.get('table').value),
        distinctUntilChanged(),
        switchMap((x: number) => this.cms.getDimensionCache({ table_id: String(x) })),
      ).subscribe((x) => {
        /** time key */
        this.group.get('drill_state.time_key').setValue(x.filter(y => y.time_key).map(y => ({
          ...y,
          identifier: y.id,
          type: y.field_type,
        }))[0]);

        /** actor key */
        this.group.get('drill_state.actor_key').setValue(x.filter(y => y.actor_key).map(y => ({
          ...y,
          identifier: y.id,
          type: y.field_type,
        }))[0]);

        this.dimension = x;
        this.updateMeasureList()
      })
    );
  }

  get isCompoundMetric() {
    return this.aggregators?.get([0, 'func'])?.value?.field_type === 'composite_metric';
  }

  updateMeasureList () {
    const hasComposite = [ViewStyle.time, ViewStyle.table, ViewStyle.number].includes(this.group.get('view').value) &&
      this.aggregators.length < 2
    this.measureFunc = [...initialOptions, ...this.dimension.filter(y =>
      y.field_type === 'custom_metric' ||
      y.field_type === 'ratio_metric' ||
      (hasComposite && y.field_type === 'composite_metric')
    )];
  }

  addMeasureForm(x: FormArray) {
    addMeasureForm(this.fb, x, this.measureFunc);
    /** 如果有多个measure，隐藏groupby并将filter置为basic */
    if (this.aggregators.value.length > 1) {
      this.showTimeCompare.setValue(false);
      this.group.get('drill_state.time_compare').setValue(null);

      this.filterType.setValue('basic');

      while (this.group.get('drill_state.filter_group').value.length > 1) {
        (this.group.get('drill_state.filter_group') as FormArray).removeAt(this.group.get('drill_state.filter_group').value.length - 1);
      }
    }
    this.updateMeasureList();
  }

  removeMeasureForm(i: number) {
    this.aggregators.removeAt(i);

    this.updateMeasureList();
  }

}
