import {Component, Input, OnDestroy, OnInit} from '@angular/core';
import {ExploreService} from "../../../../../core/services/explore.service";
import {TTOption} from "../../../../../shared/tt-cascader/interface";
import {FormArray, FormBuilder, FormControl, FormGroup, Validators} from "@angular/forms";
import {Observable, of, Subscription} from "rxjs";
import {TtSelectOption} from "../../../../../shared/tt-select/interface";
import {distinctUntilChanged, map, mergeMap, skipWhile, takeWhile, tap} from "rxjs/operators";
import {ABInfo} from "../../../../../interface/ab";
import {patchFilterForm, patchFilterGroupForm, tableFieldCompareWith} from "../../../../../shared/utils/form";
import {
  Filter,
  FilterGroup,
  FilterOperator,
  FilterType,
  FilterTypeStr,
  TableField
} from "../../../../../interface/base";
import {CommonService} from "../../../../../core/services/common.service";

@Component({
  selector: 'app-explore-ab',
  templateUrl: './explore-ab.component.html',
  styleUrls: ['./explore-ab.component.less']
})
export class ExploreAbComponent implements OnInit, OnDestroy {

  @Input() formGroup: FormGroup;
  private onSelectChange: boolean = false;
  abForm: FormGroup;
  abOpt: TtSelectOption[] = [];
  subs: Subscription[] = [];

  constructor(
    private exploreService: ExploreService,
    private commonService: CommonService,
    private formBuilder: FormBuilder
  ) {
  }

  ngOnInit() {
    const abForm = this.formGroup.get('drill_state.ab_setting') as FormGroup;
    if (abForm) {
      this.abForm = abForm;
    } else {
      this.abForm = this.formBuilder.group({
        experiment: [null, Validators.required],
        ab: [[], (control: FormControl) => control && (!control.value || !control.value.length) ? {required: true} : null]
      })
      const parent = this.formGroup.get('drill_state') as FormGroup;
      parent.setControl('ab_setting', this.abForm);
      this.abForm.setParent(parent);
    }
    this.watchExperimentChange();
    this.watchAbInfosChange();
    setTimeout(() => {
      this.watchFilterGroupChange();
    })
  }

  ngOnDestroy() {
    while (this.subs.length) {
      this.subs.shift().unsubscribe();
    }
  }

  watchExperimentChange() {
    this.subs.push(
      this.abForm.get('experiment').valueChanges.pipe(
        distinctUntilChanged(),
        tap(v => this.abForm.get('ab').reset([])),
        mergeMap(v => {
          console.log(v);
          if (!v) {
            return of<ABInfo[]>([])
          } else {
            return this.exploreService.getAbInfoList(v);
          }
        }),
        map(v => v.map(item => ({label: item.description, value: item.value}))),
      ).subscribe(v => this.abOpt = v)
    );
  }

  watchAbInfosChange() {
    this.subs.push(
      this.abForm.get('ab').valueChanges.subscribe(v => {
        if (!this.abOpt.length) {
          return;
        }
        const opts = v.map(i => this.abOpt.find(ii => ii.value === i));
        this.commonService.getDimensionCache({table_id: '10'}).subscribe(fields => {
          this.onSelectChange = true;
          const abDim = fields.find(i => i.name === 'ab_info');
          const filterGroupsValue = opts.map((i: TTOption) => {
            return {
              name: i.label,
              filter: {
                operator: 'and',
                type: 'logical',
                child_filters: [
                  {dim: abDim, operator: 'set_contains', type: 'compare', values: [i.value]}
                ]
              }
            }
          });
          const filterFormArr = this.formGroup.get('drill_state.basic_group.filter.child_filters') as FormArray;
          const filters = filterFormArr.value;
          if (filterGroupsValue.length === 1) {
            this.formGroup.get('drill_state').patchValue({filter_type: 'basic'});
            const idx = filters.findIndex(i => tableFieldCompareWith(i.dim, abDim));
            if (idx >= 0) {
              filters.splice(idx, 1, filterGroupsValue[0].filter.child_filters[0])
            } else {
              filters.push(filterGroupsValue[0].filter.child_filters[0])
            }
            patchFilterForm(this.formBuilder, filterFormArr, filters, true);
            patchFilterGroupForm(this.formBuilder, this.formGroup.get('drill_state.filter_group') as FormArray, [emptyFilterGroup()], {name: ['']}, true);
            this.formGroup.get('drill_state').patchValue({filter_group: [emptyFilterGroup()]});
            filterFormArr.patchValue(filters);
          } else {
            const basicFilter = filters.filter(i => !tableFieldCompareWith(i.dim, abDim));
            if (!basicFilter.length) {
              basicFilter.push(emptyFilter());
              patchFilterForm(this.formBuilder, filterFormArr, basicFilter, true);
              this.formGroup.get('drill_state').patchValue({filter_type: 'basic'});
              return;
            }
            patchFilterForm(this.formBuilder, filterFormArr, basicFilter, true);
            filterFormArr.patchValue(basicFilter);
            this.formGroup.get('drill_state').patchValue({filter_type: 'compare'});
            patchFilterGroupForm(this.formBuilder, this.formGroup.get('drill_state.filter_group') as FormArray, filterGroupsValue, {name: ['', Validators.required]}, true);
            this.formGroup.get('drill_state').patchValue({filter_group: filterGroupsValue});
          }
          // if (!filterGroupsValue.length) {
          //   filterGroupsValue.push(emptyFilter())
          // }
          // patchFilterGroupForm(this.formBuilder, this.formGroup.get('drill_state.filter_group') as FormArray, filterGroupsValue, {name: ['', Validators.required]}, true);
          // this.formGroup.get('drill_state').patchValue({filter_group: filterGroupsValue, filter_type: 'compare'});
          this.onSelectChange = false;
        });
      })
    );
  }

  watchFilterGroupChange() {
    let lastLength = 0;
    this.subs.push(
      this.formGroup.get('drill_state.filter_group').valueChanges
        .subscribe(v => {
          if (!this.onSelectChange && v?.length < lastLength) {
            console.log('Filter change')
            const newFilter = this.abForm.get('ab').value.filter(item =>
              v.some(group => group.filter?.child_filters?.some(child => child?.values?.includes(item))));
            this.abForm.get('ab').setValue(newFilter, {emitEvent: false});
          }
          lastLength = v?.length;
      })
    );
  }
}


function emptyFilterGroup(): FilterGroup {
  return {
    name: '',
    filter: {
      operator: 'and',
      type: 'logical',
      child_filters: [emptyFilter()]
    }
  }
}

function emptyFilter(): Filter {
  return {dim: null, operator: null, type: 'compare', values: null}
}
