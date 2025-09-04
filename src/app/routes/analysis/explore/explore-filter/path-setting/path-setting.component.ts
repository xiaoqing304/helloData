import {Component, Input, OnDestroy, OnInit} from '@angular/core';
import {FormArray, FormBuilder, FormControl, FormGroup, Validators} from "@angular/forms";
import {
  addFilterForm,
  createPathParamForm,
  getNameZh,
  getUsage,
} from "../../../../../shared/utils/form";
import {distinctUntilChanged, startWith, switchMap} from "rxjs/operators";
import {Subscription} from "rxjs";
import {CommonService} from "../../../../../core/services/common.service";
import {getDimensionType} from "../../../../../shared/utils/dictionary";
import {FunnelService} from "../../../../../core/services/funnel.service";
import {TtI18nBase} from "../../../../../shared/i18n/tt-i18n.base";
import {I18nService} from "../../../../../core/services/i18n.service";
import {FilterMode, TableField} from "../../../../../interface/base";

@Component({
  selector: 'app-path-setting',
  templateUrl: './path-setting.component.html',
  styleUrls: ['./path-setting.component.less']
})
export class PathSettingComponent extends TtI18nBase implements OnInit, OnDestroy {
  @Input() group: FormGroup;

  FilterMode = FilterMode
  pathForm: FormGroup
  subscriptions: Subscription[] = []
  dimension: TableField[] = []
  funnelsList = []
  tables = []
  filterFunnel = []
  filters: FormArray

  get filterControls() {
    return this.filters && this.filters.controls || []
  }

  constructor(
    private fb: FormBuilder,
    private cms: CommonService,
    private funnelService: FunnelService,
    protected i18nService: I18nService
  ) {
    super(i18nService)
  }

  ngOnInit() {
    this.pathSettingInit()
    this.watchTableValueChange()
    this.getFunnelList()
    this.getTables()
  }

  ngOnDestroy(): void {
    while (this.subscriptions.length) {
      this.subscriptions.shift().unsubscribe()
    }
    (this.group.get('drill_state') as FormGroup).removeControl('path_param')
  }

  pathSettingInit() {
    if (!this.group.get('drill_state.path_param')) {
      this.pathForm = createPathParamForm(this.fb)
      const state = this.group.get('drill_state') as FormGroup
      state.setControl('path_param', this.pathForm)
      this.pathForm.setParent(state)
    } else {
      this.pathForm = this.group.get('drill_state.path_param') as FormGroup
    }
    this.filters = this.pathForm.get('target_event.filter.child_filters') as FormArray
    this.subscriptions.push(
      this.pathForm.get('target_event.actor_column')
        .valueChanges
        .pipe(distinctUntilChanged())
        .subscribe(v => {
          if (this.pathForm.get('target_event.actor_column').value) {
            const field = this.dimension.find(i => i.id === v);
            const aggregate = this.group.get('drill_state.aggregators.0');
            aggregate?.patchValue({dim: field});
            this.clearDirtyValue(true)
            this.group.patchValue({drill_state: {actor_key: field}})
          }
        })
    )
  }

  validatorRequired = (type) => {
    return (control: FormControl) => {
      const eventType = this.pathForm && this.pathForm.get('target_event.type').value
      return type === eventType && control.dirty && Validators.required(control)
    }
  }

  watchTableValueChange() {
    /**  数据源变动 */
    this.subscriptions.push(
      this.group.get('table').valueChanges.pipe(
        startWith(this.group.get('table').value),
        distinctUntilChanged(),
        switchMap((x: number) => this.cms.getDimensionCache({table_id: String(x)})),
      ).subscribe((x) => {
        this.dimension = x.filter(y => y.actor_key);
        this.pathForm.get('target_event').patchValue({
          type: 'common_filter',
          filter: {
            type: 'logical',
            operator: 'and',
            child_filters: [{
              type: 'compare',
              dim: null,
              operator: null,
              values: null,
            }],
          },
          actor_column: null,
          funnel_step: {
            funnel_id: null,
            step: 1
          }
        })
        this.updateFunnelOptions()
      })
    )
  }

  clearDirtyValue(dirty?: boolean) {
    const actor = this.pathForm.get('target_event.actor_column')
    const funnel = this.pathForm.get('target_event.funnel_step.funnel_id')
    if (actor.value && this.dimension.length && !this.dimension.find(i => i.id === actor.value)) {
      setTimeout(() => dirty ? actor.setValue(null) : actor.reset(null))
    }
    if (funnel.value && this.filterFunnel.length && !this.filterFunnel.find(i => i.id === funnel.value)) {
      setTimeout(() => dirty ? funnel.setValue(null) : funnel.reset(null))
    }
  }

  getTables() {
    this.cms.getDatasetCache().subscribe(table => {
      this.tables = table
      this.updateFunnelOptions()
    })
  }

  getFunnelList() {
    this.funnelService.listFunnels({fetch_all: 1}).subscribe(funnels => {
      this.funnelsList = funnels
      this.updateFunnelOptions()
    })
  }

  updateFunnelOptions() {
    const table = this.tables.find(i => i.id === this.group.get('table').value)
    // @ts-ignore
    this.filterFunnel = this.funnelsList.filter(i => i.table === (table && table.alias))
  }

  optionsFormatter(optionItem) {
    return {
      nzLabel: optionItem.alias,
      nzValue: optionItem.id
    }
  }

  filterFunc(optionItem) {
    return {
      nzLabel: optionItem.alias,
      nzValue: optionItem.id
    }
  }

  funnelFormatter(item) {
    return {
      nzLabel: item.name,
      nzValue: item.id
    }
  }

  getDimensionType(x) {
    return getDimensionType(x.field_type);
  }

  getUsage(x) {
    return getUsage(x);
  }

  getNameZh(x) {
    return getNameZh(x);
  }

  removeFilterForm(j) {
    this.filters.removeAt(j)
  }

  addFilterForm() {
    this.filters.push(
      this.fb.group({
        type: this.fb.control('compare'),
        dim: [null, this.validatorRequired('common_filter')],
        operator: [null, this.validatorRequired('common_filter')],
        values: this.fb.control([], this.validatorRequired('common_filter')),
      })
    )
  }
}
