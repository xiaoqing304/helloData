import {Component, Input, OnInit} from '@angular/core';
import {FormArray, FormBuilder, FormGroup} from "@angular/forms";
import {FilterMode, TableField} from "../../interface/base";
import {TtI18nBase} from "../i18n/tt-i18n.base";
import {I18nService} from "../../core/services/i18n.service";
import {addFilterForm} from "../utils/form";
import {InputBoolean} from "ng-zorro-antd";

@Component({
  selector: 'app-filter-logical-group',
  templateUrl: './filter-logical-group.component.html',
  styleUrls: ['./filter-logical-group.component.less']
})
export class FilterLogicalGroupComponent extends TtI18nBase implements OnInit {

  @Input() filterForm: FormGroup;
  @Input() actorKey: TableField | string | null;
  @Input() tableId: string | number;
  @Input() filterMode: FilterMode;
  @Input() @InputBoolean() disabledSwitch: boolean
  constructor(
    protected i18nService: I18nService,
    private fb: FormBuilder
  ) {
    super(i18nService)
  }

  ngOnInit(): void {
  }

  get childFilters() {
    return this.filterForm?.get('child_filters') as FormArray;
  }

  removeFilterForm(i: number) {
    this.childFilters.removeAt(i);
    this.childFilters.markAsDirty();
  }

  addFilter() {
    addFilterForm(this.fb, this.childFilters)
    this.childFilters.markAsDirty();
  }
}
