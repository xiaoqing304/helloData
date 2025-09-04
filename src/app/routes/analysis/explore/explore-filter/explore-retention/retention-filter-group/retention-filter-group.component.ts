import {Component, Input, OnInit} from '@angular/core';
import {AbstractControl, FormArray, FormBuilder, FormControl, FormGroup} from "@angular/forms";
import {TtI18nBase} from "../../../../../../shared/i18n/tt-i18n.base";
import {I18nService} from "../../../../../../core/services/i18n.service";
import {createFilterForm, createFilterGroup} from "../../../../../../shared/utils/form";
import {InputBoolean} from "ng-zorro-antd";
import {FilterMode} from "../../../../../../interface/base";

@Component({
  selector: 'app-retention-filter-group',
  templateUrl: './retention-filter-group.component.html',
  styleUrls: ['./retention-filter-group.component.less']
})
export class RetentionFilterGroupComponent extends TtI18nBase implements OnInit {

  @Input() group: FormGroup;
  @Input() name: string;
  @Input() @InputBoolean() notRequired = false;

  filterForm: FormGroup;
  filterArray: FormArray;
  FilterMode = FilterMode;
  constructor(
    protected i18nService: I18nService,
    private fb: FormBuilder
  ) {
    super(i18nService)
  }

  ngOnInit(): void {
    this.createForm();
  }

  createForm() {
    if (!this.group) return;
    const filterForm = this.group.get('drill_state.' + this.name) as FormGroup;
    if (!filterForm) {
      const filters = this.fb.array([]);
      filters.push(createFilterForm(this.fb, this.notRequired));
      this.filterForm = createFilterGroup(this.fb, {name: this.name}, filters);
      const parent = this.group.get('drill_state') as FormGroup;
      parent.setControl(this.name, this.filterForm);
      this.filterForm.setParent(parent);
      this.filterArray = filters;
    } else {
      this.filterForm = filterForm;
      this.filterArray = this.filterForm.get('filter.child_filters') as FormArray;
    }
  }

  removeFilterForm(i) {
    this.filterArray.removeAt(i);
  }
  clearFilterForm(i) {
    this.filterArray.get(String(i))?.patchValue({dim: null, operator: '', values: []});
  }
  addFilterForm() {
    const filter = createFilterForm(this.fb, this.notRequired);
    this.filterArray.push(filter);
  }
}
