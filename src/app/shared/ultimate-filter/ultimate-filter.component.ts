import {
  ChangeDetectionStrategy,
  ChangeDetectorRef,
  Component,
  Input,
  OnDestroy,
  OnInit,
  QueryList,
  ViewChildren
} from '@angular/core';
import {FormArray, FormBuilder, FormGroup} from "@angular/forms";
import {FilterMode, FilterType, TableField} from "../../interface/base";
import {InputBoolean} from "ng-zorro-antd";
import {I18nService} from "../../core/services/i18n.service";
import {addFilterForm, createFilterForm} from "../utils/form";
import {TtI18nBase} from "../i18n/tt-i18n.base";
import {ExploreService} from "../../core/services/explore.service";
import {TransformFilterSelectComponent} from "../transform-filter-select/transform-filter-select.component";
import {Subscription} from "rxjs";

@Component({
  selector: 'app-ultimate-filter',
  templateUrl: './ultimate-filter.component.html',
  styleUrls: ['./ultimate-filter.component.less']
})
export class UltimateFilterComponent extends TtI18nBase implements OnInit, OnDestroy {

  FilterType = FilterType;
  sub: Subscription;
  @Input() filterForm: FormGroup;
  @Input() filterEvents: string[];
  @Input() actorKey: TableField | string | null;
  @Input() tableId: string | number;
  @Input() filterMode: FilterMode;
  @Input() @InputBoolean() disabledSwitch: boolean;
  @Input() @InputBoolean() hideOuterBtn: boolean;
  @Input() @InputBoolean() disableValid: boolean;
  @Input() needTransform: boolean = true;
  @Input() maxDepth = Infinity;
  @Input() depth = 0;
  @Input() direction: 'vertical' | 'horizontal' = 'horizontal';
  expandSlider = false;

  @ViewChildren(TransformFilterSelectComponent) transformFilterComps: QueryList<TransformFilterSelectComponent>;
  constructor(
    protected i18nService: I18nService,
    private exploreService: ExploreService,
    private fb: FormBuilder
  ) {
    super(i18nService);
    this.sub = exploreService.expandFilter$.subscribe(v => {
      this.expandSlider = v;
      if (!v) {
        this.transformFilterComps?.toArray().forEach(comp => {
          comp.showTexts();
        })
      }
    })
  }

  ngOnInit(): void {
  }
  ngOnDestroy() {
    this.sub.unsubscribe();
  }

  get childFilters() {
    return this.filterForm?.get('child_filters') as FormArray;
  }

  removeFilterForm(i: number) {
    this.childFilters.removeAt(i);
    this.childFilters.markAsDirty();
    if (this.depth !== 0) {
      this.upgradeDepth(this.filterForm);
    }
  }

  upgradeDepth(formGroup: FormGroup) {
    if (!formGroup) {
      return;
    }
    const childFilters = formGroup.get('child_filters') as FormArray;
    if (!childFilters) {
      return;
    }
    if (formGroup.parent instanceof FormArray) {
      const parent = formGroup.parent;
      const idx = parent.controls.indexOf(formGroup);
      if (childFilters.length === 1) {
        const firstChild = childFilters.controls[0];
        parent.setControl(idx, firstChild);
        firstChild.setParent(parent);
        this.upgradeNext(parent);
      } else if (!childFilters.length) {
        parent.removeAt(idx);
        this.upgradeNext(parent);
      }
    } else if (
      formGroup.parent instanceof FormGroup &&
      childFilters.length === 1 &&
      childFilters.controls[0].value?.type === FilterType.Logical
    ) {
      const key = Object.keys(formGroup.parent.controls).find(i  => formGroup.parent.controls[i] === formGroup);
      const child = childFilters.controls[0];
      formGroup.parent.setControl(key, child);
      child.setParent(formGroup.parent);
    }
  }
  upgradeNext(formGroup: FormArray) {
    if (formGroup.parent instanceof FormGroup && formGroup.get('type')?.value === FilterType.Logical) {
      this.upgradeDepth(formGroup.parent);
    }
  }

  addFilter() {
    addFilterForm(this.fb, this.childFilters, this.disableValid)
    this.childFilters.markAsDirty();
  }

  addOuterFilter() {
    if (this.childFilters?.length > 1 &&
      this.filterForm.parent instanceof FormGroup &&
      this.depth + this.getMaxDepth(this.filterForm) < this.maxDepth
    ) {
      const parent = this.filterForm.parent as FormGroup;
      const filter = createFilterForm(this.fb, true);
      const key = Object.keys(parent.controls).find(i  => parent.controls[i] === this.filterForm);
      console.log(key);
      filter.reset({
        type: FilterType.Logical,
        operator: 'and'
      })
      const children = this.fb.array([]);
      children.push(this.filterForm);
      children.push(createFilterForm(this.fb, this.disableValid));
      filter.setControl('child_filters', children);
      filter.setParent(parent);
      parent.setControl(key, filter);
    } else {
      this.addFilter();
    }
  }

  getMaxDepth(form: FormGroup): number {
    const children = form.get('child_filters') as FormArray;
    if (children && children.length) {
      return Math.max(...children.controls.map((i: FormGroup) => {
        return 1 + this.getMaxDepth(i);
      }))
    } else {
      return 0
    }
  }

  addSubFilterForm(i: number) {
    const filter = createFilterForm(this.fb, this.disableValid);
    const current = this.childFilters.controls[i] as FormGroup;
    const value = current.value;
    const children = this.fb.array([]);
    children.push(filter);
    children.push(createFilterForm(this.fb, this.disableValid));
    current.setControl('child_filters', children);
    current.reset({
      type: FilterType.Logical,
      operator: 'and',
      child_filters: [value]
    });
  }
}
