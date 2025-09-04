import { Component, OnInit, Input, AfterViewInit } from '@angular/core';
import {FormGroup, FormBuilder, FormArray, Validators, Form} from '@angular/forms';
import { CommonService} from '../../../../../core/services/common.service';
import { distinctUntilChanged } from 'rxjs/operators';
import {getDimensionType} from '../../../../utils/dictionary';
import {addFilterGroupForm, addFilterForm, dirtyRequired} from 'src/app/shared/utils/form';
import { CdkDragDrop, moveItemInArray } from '@angular/cdk/drag-drop';
import {TtI18nBase} from "../../../../i18n/tt-i18n.base";
import {I18nService} from "../../../../../core/services/i18n.service";
import {FilterMode, TableField} from "../../../../../interface/base";


@Component({
  selector: 'app-funnel-filter',
  templateUrl: './funnel-filter.component.html',
  styleUrls: ['./funnel-filter.component.css']
})
export class FunnelFilterComponent extends TtI18nBase implements OnInit, AfterViewInit {
  private _show: boolean
  @Input() filterGroup: FormArray;
  @Input() group: FormGroup;
  @Input() name: string;
  @Input() isFilterGroup: boolean;
  @Input()
  set show (val: boolean) {
    this._show = val
    if (val) {
      this.createGlobalFilters()
    } else {
      this.removeGlobalFilters()
    }
  };
  get show (): boolean {
    return this._show
  }

  constructor(
    private fb: FormBuilder,
    private cms: CommonService,
    protected i18nService: I18nService
  ) {
    super(i18nService)
  }

  FilterMode = FilterMode;
  ngOnInit() {
  }

  ngAfterViewInit(): void {
    const initialValue = this.group.get(this.name).value;
    this.group.get('table').valueChanges.pipe(
      distinctUntilChanged((a, b) => (a && a.id) !== (b && b.id)),
    ).subscribe((ds: number) => {
      this.removeFormArrayItem();
      this.group.patchValue({ [this.name]: initialValue });
    });
  }

  createGlobalFilters () {
    if (this.filterGroup && !this.filterGroup.length) this.addFilterGroupForm(this.filterGroup)
  }

  removeGlobalFilters() {
    if (!this.isFilterGroup) {
      this.filterGroup.clear()
    }
  }

  addFilterGroupForm(x: FormArray) {
    /** 使用公共util */
    addFilterGroupForm(this.fb, x, { step_title: [null, control => this.isFilterGroup ? dirtyRequired(control) : null] });
  }

  removeFilterGroupForm(i: number) {
    this.filterGroup.removeAt(i);
  }

  addFilterForm(x: FormArray) {
    /** 使用公共util */
    addFilterForm(this.fb, x);
  }

  removeFilterForm(x: FormArray, i: number) {
    x.removeAt(i);
  }

  getDimensionType(x) {
    return getDimensionType(x.field_type);
  }

  asciiTransform(i: number) {
    return String.fromCharCode(i + 65);
  }

  compareFn(c1: TableField, c2: TableField): boolean {
    return c1 && c2 ? c1.alias === c2.alias : c1 === c2;
  }

  transformType(x: any) {
    return x as FormArray;
  }

  drop(event: CdkDragDrop<any[]>) {
    moveItemInArray(
      this.filterGroup.controls,
      event.previousIndex,
      event.currentIndex
    );
  }

  removeFormArrayItem() {
    /** 删除多余group */
    while (this.group.get('steps').value.length > 2) {
      (this.group.get('steps') as FormArray).removeAt(this.group.get('steps').value.length - 1);
    }
    /** 删除多余filter */
    while ((this.group.get('steps') as FormArray).controls[0].get('filter.child_filters').value.length > 1) {
      ((this.group.get('steps') as FormArray).controls[0].get('filter.child_filters') as FormArray).
        removeAt((this.group.get('steps') as FormArray).controls[0].get('filter.child_filters').value.length - 1);
    }
  }
}
