import {Component, OnInit, Input, OnDestroy} from '@angular/core';
import {FormGroup, FormBuilder, FormControl, ValidationErrors} from '@angular/forms';
import {CommonService} from "../../../../../core/services/common.service";
import {isBlank, isNumberType} from "../../../../../shared/utils/unit";
import {I18nService} from "../../../../../core/services/i18n.service";
import {TtI18nBase} from "../../../../../shared/i18n/tt-i18n.base";
import {getDimensionType} from "../../../../../shared/utils/dictionary";
import {Subscription} from "rxjs";
import {TableField, ViewStyle} from "../../../../../interface/base";

@Component({
  selector: 'app-groupby',
  templateUrl: './groupby.component.html',
  styleUrls: ['./groupby.component.css']
})
export class GroupbyComponent extends TtI18nBase implements OnInit, OnDestroy {

  private filterType = 'default'
  @Input() group: FormGroup;

  @Input() set filterMode(v: string) {
    this.filterType = v;
    this.updateFilterFn();
  }

  get filterMode() {
    return this.filterType;
  }

  constructor(
    private fb: FormBuilder,
    private commonService: CommonService,
    protected i18nService: I18nService
  ) {
    super(i18nService)
  }

  subs: Subscription[] = [];
  groupBy: FormControl;
  dimensionModel = 'multiple';
  defaultFilter = (t: TableField) => (t.data_type !== 'double' && t.groupable) || ['metric', 'funnel'].includes(getDimensionType(t.field_type))
  funcs = [this.defaultFilter]
  displayForm: FormGroup;

  ngOnInit() {
    const displayForm = this.group.get('drill_state.display_param');
    const groupBy = this.group.get('drill_state.group_by') as FormControl;
    if (displayForm) {
      this.displayForm = displayForm as FormGroup;
    } else {
      this.displayForm = this.fb.group({
        combine_after_top: [10]
      });
      (this.group.get('drill_state') as FormGroup).setControl('display_param', this.displayForm);
      this.displayForm.setParent(this.group.get('drill_state') as FormGroup);
    }
    if (groupBy) {
      this.groupBy = groupBy;
    } else {
      this.groupBy = this.fb.control([], this.validator);
      (this.group.get('drill_state') as FormGroup).setControl('group_by', this.groupBy);
      this.groupBy.setParent(this.group.get('drill_state') as FormGroup);
    }

    this.subs.push(
      this.group.get('view').valueChanges.subscribe(v => {
        this.updateFilterFn();
      })
    )
  }

  ngOnDestroy() {
    this.subs.forEach(i => i.unsubscribe())
  }

  get showTopN () {
    return ![ViewStyle.distribution, ViewStyle.samples, ViewStyle.path].includes(this.group.get('view').value)
  }

  updateFilterFn() {
    const filters = []
    switch (this.filterType) {
      case 'samples':
        filters.push((field) => !['measure', 'compound', 'predefine_filter'].includes(getDimensionType(field.field_type)));
        filters.push((field) => field.field_type !== 'predefine_filter' && field.alias !== 'quick_event_id')
        break;
      case 'distribution':
        filters.push((filed) => isNumberType(filed.data_type) ||
          ['metric', 'funnel'].includes(getDimensionType(filed.field_type)))
        break;
      default:
        filters.push(this.defaultFilter)
    }
    switch (this.group?.get('view')?.value) {
      case 'time_line':
      case 'box':
        filters.push((field) => !['__hour__', '__day__'].includes(field.alias))
        break;
      default:
    }
    this.funcs = filters;
  }

  get placeholder() {
    switch (this.filterMode) {
      case 'path':
      case 'distribution':
        return this.i18nText('common.placeholder.select') || '请选择';
      default:
        return this.i18nText('explore.form.groupBy.placeholder') || '分组字段';

    }
  }

  get maxCount() {
    switch (this.group.get('view').value) {
      case 'distribution':
        return 1;
      case 'time_line':
        return 4;
      case 'samples':
        return Infinity;
      default:
        return 5;
    }
  }

  validator = (control: FormControl): ValidationErrors => {
    const view = this.group.get('view');
    if (['distribution', 'path'].includes(view.value) && control.dirty && isBlank(control.value)) {
      return {required: true}
    }
    if (control?.value && this.funcs.some(v => control.value?.some(ii => !v(ii)))) {
      return {typeError: true}
    }
    return null
  }
}
