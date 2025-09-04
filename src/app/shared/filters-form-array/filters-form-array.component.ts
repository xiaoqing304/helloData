import {Component, Input, OnInit} from '@angular/core';
import {FormArray, FormBuilder} from "@angular/forms";
import {addFilterForm} from "../utils/form";
import {TtI18nBase} from "../i18n/tt-i18n.base";
import {I18nService} from "../../core/services/i18n.service";
import {InputBoolean} from "ng-zorro-antd";
import {FilterMode} from "../../interface/base";

@Component({
  selector: 'filters-form-array',
  templateUrl: './filters-form-array.component.html',
  styleUrls: ['./filters-form-array.component.css']
})
export class FiltersFormArrayComponent extends TtI18nBase implements OnInit {

  @Input() formArray: FormArray;
  @Input() actorKey: any;
  @Input() tableId: string | number;
  @Input() @InputBoolean() needTransform: boolean = false;

  FilterMode = FilterMode
  constructor(
    private fb: FormBuilder,
    protected i18nService: I18nService
  ) {
    super(i18nService)
  }

  ngOnInit() {
  }

  removeFilterForm (index: number) {
    this.formArray.removeAt(index)
  }

  addFilterForm () {
    addFilterForm(this.fb, this.formArray)
  }
}
