import {Component, OnInit, Input, AfterViewInit, ElementRef, OnDestroy, NgZone} from '@angular/core';
import {FormGroup, FormBuilder, FormArray, FormControl, Form, Validators} from '@angular/forms';
import { CommonService} from '../../../../../core/services/common.service';
// tslint:disable-next-line: max-line-length
import {getDimensionType} from '../../../../../shared/utils/dictionary';
import {
  addFilterGroupForm,
  addFilterForm,
  asciiTransform,
  copyFilterGroupForm,
  filterFormValidator, filterValuesValidator, createFilterGroup, patchFilterGroupForm
} from 'src/app/shared/utils/form';
import {TtI18nBase} from "../../../../../shared/i18n/tt-i18n.base";
import {I18nService} from "../../../../../core/services/i18n.service";
import {FilterGroup, FilterMode, TableField, ViewStyle} from "../../../../../interface/base";
import {ExploreService} from "../../../../../core/services/explore.service";

@Component({
  selector: 'app-filter',
  templateUrl: './filter.component.html',
  styleUrls: ['./filter.component.less']
})
export class FilterComponent extends TtI18nBase implements OnInit, AfterViewInit, OnDestroy {

  @Input() group: FormGroup;
  @Input() disableFilterCompare: boolean;

  constructor(
    private ngZone: NgZone,
    private el: ElementRef<HTMLElement>,
    private fb: FormBuilder,
    private exploreService: ExploreService,
    protected i18nService: I18nService
  ) {
    super(i18nService);
  }

  basicGroup: FormGroup;
  filterType: FormControl;
  filterGroup: FormArray;
  FilterMode = FilterMode
  /** 联动 */
  showTimeCompare = null;
  aggregators = null;

  get basicFormArr() {
    return this.basicGroup?.get('filter.child_filters') as FormArray;
  }

  ngOnInit() {
    const filterGroup = <FormArray>this.group.get('drill_state.filter_group')
    const filterType = <FormControl>this.group.get('drill_state.filter_type')
    this.basicGroup = <FormGroup>this.group.get('drill_state.basic_group')
    if (!filterGroup || !filterType) {
      this.filterGroupInit()
    } else {
      this.filterGroup = filterGroup
      this.filterType = filterType
    }
  }

  ngAfterViewInit(): void {
    this.showTimeCompare = this.group.get('drill_state.show_time_compare');
    this.aggregators = this.group.get('drill_state.aggregators');
  }
  ngOnDestroy() {
  }

  t: any;
  expandSlider = () => {
    this.ngZone.runOutsideAngular(() => {
      clearTimeout(this.t);``
      this.t = setTimeout(() => {
        this.exploreService.expandFormSlider(true);
      }, 200)
    })
  }

  disableChangeType() {
    return location.pathname.endsWith('explore/ab') && this.filterGroup.length > 1;
  }

  filterGroupInit() {
    console.log('filterGroupInit');
    this.filterType = this.fb.control('basic');
    this.filterGroup = this.fb.array([]);
    (this.group.get('drill_state') as FormGroup).setControl('filter_type', this.filterType);
    (this.group.get('drill_state') as FormGroup).setControl('filter_group', this.filterGroup);
    this.filterType.setParent(this.group.get('drill_state') as FormGroup);
    this.filterGroup.setParent(this.group.get('drill_state') as FormGroup);

    this.setFilterGroupForm([{
      name: this.asciiTransform(0),
      filter: {
        operator: 'and',
        type: 'logical',
        child_filters: [{dim: null, operator: null, type: 'compare', values: []}]
      }
    }]);
  }

  lastFilterType: string;
  lastGroupValue: any;
  onFilterTypeChange(x: string) {
    if (this.lastFilterType === x) {
      return;
    }
    this.lastFilterType = x;
    if (x) {
      if (this.filterType.value === 'compare') {
        this.showTimeCompare.setValue(false);
        this.group.get('drill_state.time_compare').setValue(null);


        while (this.aggregators?.length > 1) {
          this.aggregators.removeAt(this.aggregators.length - 1);
        }
        if (this.lastGroupValue) {
          this.setFilterGroupForm(this.lastGroupValue, true);
        }
      } else {
        this.lastGroupValue = this.group.get('drill_state.filter_group').value;
        this.setFilterGroupForm([{
          name: '',
          filter: {
            operator: 'and',
            type: 'logical',
            child_filters: [{dim: null, operator: null, type: 'compare', values: null}]
          }
        }])
      }
    }
  }

  setFilterGroupForm(value: FilterGroup[], nameRequired?: boolean) {
    patchFilterGroupForm(this.fb, this.group.get('drill_state.filter_group') as FormArray, value,
      {name: nameRequired ? [null, Validators.required] : []}, true)
    this.group.get('drill_state.filter_group').patchValue(value);
  }

  addFilterGroupForm(x: FormArray) {
    /** 使用公共util */
    addFilterGroupForm(this.fb, x, { name: this.fb.control(`${asciiTransform(x.length)}`) }, true);
  }

  removeFilterGroupForm(i: number) {
    this.filterGroup.removeAt(i);
  }

  copyFilterGroupForm(currentForm: FormGroup) {
    const newFilter = copyFilterGroupForm(this.fb, currentForm, asciiTransform(this.filterGroup.length), true)
    this.filterGroup.push(newFilter)
  }

  addFilterForm(x: FormArray) {
    /** 使用公共util */
    addFilterForm(this.fb, x, true);
  }

  removeFilterForm(x: FormArray, i: number) {
    x.removeAt(i);
  }
  clearFilterValue(x: FormArray, i: number) {
    x.get(String(i)).patchValue({dim: null, operator: '', values: []})
  }

  getDimensionType(x) {
    return getDimensionType(x.field_type);
  }

  compareFn(c1: TableField, c2: TableField): boolean {
    return c1 && c2 ? c1.name === c2.name : c1 === c2;
  }

  transformType(x: any) {
    return x as FormArray;
  }

  asciiTransform(i: number) {
    return String.fromCharCode(i + 65);
  }

  showTip(filter: FormGroup) {
    const {dim, operator, values} = filter.value
    return dim && dim.alias === 'app_name' && operator === 'in' && values && values.toString() === 'putong,putong-light'
  }
}
