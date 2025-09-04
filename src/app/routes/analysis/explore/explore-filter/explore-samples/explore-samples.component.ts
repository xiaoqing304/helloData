import {Component, OnInit, Input, OnDestroy} from '@angular/core';
import {FormBuilder, FormGroup, Validators} from '@angular/forms';
import {Subscription} from "rxjs";
import {getDimensionType, isWindowMetric} from "../../../../../shared/utils/dictionary";
import {I18nService} from "../../../../../core/services/i18n.service";
import {TtI18nBase} from "../../../../../shared/i18n/tt-i18n.base";
import {TableField} from "../../../../../interface/base";
import {isNumberType} from "../../../../../shared/utils/unit";

@Component({
  selector: 'app-explore-samples',
  templateUrl: './explore-samples.component.html',
  styleUrls: ['./explore-samples.component.css']
})
export class ExploreSamplesComponent extends TtI18nBase implements OnInit, OnDestroy {

  @Input() group: FormGroup;
  samplesParam: FormGroup;
  sub: Subscription;

  filterFns = [(dim: TableField) => isNumberType(dim.data_type) || ['metric', 'funnel'].includes(getDimensionType(dim.field_type))];
  constructor(
    private fb: FormBuilder,
    protected i18nService: I18nService
  ) {
    super(i18nService)
  }

  ngOnInit() {
    this.samplesParamInit()
    this.watchColumnsChange()
  }
  ngOnDestroy(): void {
    this.sub?.unsubscribe()
  }

  samplesParamInit () {
    if (!this.group.get('drill_state.samples_param')) {
      this.samplesParam = this.fb.group({
        global_limit: [1000, Validators.required],
        user_limit: [1000, Validators.required],
        sort_by: [null],
        sort_direction: ['desc', Validators.required]
      });
      const state = this.group.get('drill_state') as FormGroup
      state.setControl('samples_param', this.samplesParam);
      this.samplesParam.setParent(state);
    } else {
      this.samplesParam = this.group.get('drill_state.samples_param') as FormGroup
    }
  }

  watchColumnsChange () {
    this.sub = this.group.get('drill_state.group_by')?.valueChanges.subscribe(v => {
      if (v.some(i => this.disableUserLimitType(i.field_type))) {
        this.samplesParam.get('user_limit').setValue(1)
        this.samplesParam.get('user_limit').disable()
      } else {
        this.samplesParam.get('user_limit').enable()
      }
    })
  }

  disableUserLimitType (type) {
    switch (type) {
      case 'user_max_terminal_state':
      case　'time_avg_between_steps':
      case　'duration_between_steps':
      case 'per_actor_metric':
      case 'per_actor_metric_prev2t':
      case 'per_actor_metric_prev':
      case 'per_actor_metric_curr':
      case 'per_actor_metric_next':
        return true
      default:
        return false
    }
  }
}
