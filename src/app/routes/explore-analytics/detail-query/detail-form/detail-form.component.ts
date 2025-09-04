import { Component, OnInit } from '@angular/core';
import {EventFieldsService} from "../../event-fields.service";
import {EventAnalyticsService} from "../../event/event-analytics.service";
import {FormArray, FormControl, FormGroup} from "@angular/forms";
import {CdkDragDrop, moveItemInArray} from "@angular/cdk/drag-drop";
import {DetailQueryService} from '../detail-query.service';
import {EventAnalysisFieldFunc} from "../../../../interface/query";
import {FieldCategory, FilterMode, FilterType, TableField} from "../../../../interface/base";
import {isNumberType} from "../../../../shared/utils/unit";
import { getDimensionType } from 'src/app/shared/utils/dictionary';

@Component({
  selector: 'app-detail-form',
  templateUrl: './detail-form.component.html',
  styleUrls: ['./detail-form.component.less']
})
export class DetailFormComponent implements OnInit {

  selectFilterFn = (field: TableField) =>isNumberType(field.data_type) || field.category_type === FieldCategory.ActorMetric 
  filterFns = [(field) => !['measure', 'compound', 'predefine_filter'].includes(getDimensionType(field.field_type)) , (field) => field.field_type !== 'predefine_filter' && field.alias !== 'quick_event_id']
  labels$ = this.eventFieldsService.getBusinessLabelList()
  readonly EventAnalysisFieldFunc = EventAnalysisFieldFunc;
  funcs = Object.keys(EventAnalysisFieldFunc);

  constructor(
    private eventFieldsService: EventFieldsService,
    private detailQueryService: DetailQueryService,
  ) { }

  get form() {
    return this.detailQueryService.form;
  }
  get dimension() {
    return this.form.get('dimension') as FormArray;
  }
  get crowds() {
    return this.form.get('crowds') as FormArray;
  }
  get globalFilter() {
    return this.form.get('filters.filter') as FormGroup
  }

  get eventFieldsNames() {
    return this.detailQueryService.getEvents()
  }

  get hasCompare() {
    return this.detailQueryService.hasCompare();
  }

  get table (){
    return this.form.get('table').value
  }

  hasFilterChild(item: any) {
    const children = item.get('child_filters') as FormArray;
    return children.length > 1 ||
      children.controls.some(i => i.get('type')?.value === FilterType.Logical || !!i.get('dim')?.value )
  }

  ngOnInit(): void {
  }

  drop(event: CdkDragDrop<any[]>, arr: FormArray) {
    moveItemInArray(
      arr.controls,
      event.previousIndex,
      event.currentIndex
    );
    arr.patchValue(arr.controls.map(i => i.value))
  }
  dropControlsValue(event: CdkDragDrop<any[]>, control: FormControl) {
    const values = [...control.value];
    moveItemInArray(
      values,
      event.previousIndex,
      event.currentIndex
    );
    control.setValue(values);
  }

  get dimensionValueControl() {
    return this.form.get('dimensionValues') as FormControl
  }

  get dimOptions() {
    return this.detailQueryService.dimensionOptions;
  }

  getDimensionValueName(v: any) {
    return this.dimOptions?.find(i => i.value === v)?.label || v;
  }

  removeDimValue(i: number) {
    const value = [...(this.dimensionValueControl.value || [])];
    value.splice(i, 1)
    this.dimensionValueControl.setValue(value);
  }

  readonly FilterMode = FilterMode;

}
