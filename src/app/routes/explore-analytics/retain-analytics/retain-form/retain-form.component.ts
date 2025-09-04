import {Component, OnDestroy, OnInit} from '@angular/core';
import {TrackServerReqService} from "../../../../core/services/track-server-req.service";
import {RetainAnalyticsService} from "../retain-analytics.service";
import {EventFieldsService} from "../../event-fields.service";
import {FormArray, FormBuilder, FormControl, FormGroup} from "@angular/forms";
import {CdkDragDrop, moveItemInArray} from "@angular/cdk/drag-drop";
import {FieldCategory, FilterMode, FilterType, TableField} from "../../../../interface/base";
import {forkJoin, Subscription} from "rxjs";
import {createLogicFilterGroup, tableFieldCompareWith} from "../../../../shared/utils/form";
import {EventAnalysisFieldFunc} from "../../../../interface/query";


@Component({
  selector: 'app-retain-form',
  templateUrl: './retain-form.component.html',
  styleUrls: ['./retain-form.component.less']
})
export class RetainFormComponent implements OnInit {

  filterFn = (v: TableField) => true;
  eventList: TableField[] = [];
  evSub: Subscription = this.eventFieldsService.getEventFields().subscribe(v => this.updateFilterFunc(v))

  constructor(
    private fb: FormBuilder,
    private tsr: TrackServerReqService,
    private eventFieldsService: EventFieldsService,
    private retainAnalyticsService: RetainAnalyticsService
  ) {
  }

  ngOnInit(): void {
  }
  ngOnDestroy() {
    this.evSub.unsubscribe();
  }
  get crowds() {
    return this.form.get('crowds') as FormArray
  }
  get dimension() {
    return this.form.get('dimension') as FormArray
  }
  get form() {
    return this.retainAnalyticsService.form;
  }
  get eventFieldsNames() {
    return this.retainAnalyticsService.getEvents()
  }

  get tableId() {
    return this.tsr.currentApp?.factTableId
  }

  get stepArray(): FormArray {
    return this.form.get('steps') as FormArray
  }

  get startEvent(): FormArray {
    return this.form.get('startEvent') as FormArray
  }


  get compareEvent(): FormArray {
    return this.form.get('compareEvent') as FormArray
  }


  get endEvent(): FormArray {
    return this.form.get('endEvent') as FormArray
  }

  get globalFilter() {
    return this.form.get('filters.filter') as FormGroup
  }

  updateFilterFunc(list: TableField[]) {
    this.eventList = list
    this.filterFn = (e: TableField) => [FieldCategory.CircleEvent, FieldCategory.TrackEvent, FieldCategory.PredefineFilter, FieldCategory.CombineEvent].includes(e.category_type) && list.some(i => tableFieldCompareWith(i, e))
  }

  getFilterGroup(item: any) {
    return (item as FormGroup)?.get('child_filters.1') as FormGroup | null
  }

  hasFilterChild(item: any) {
    const children = item.get('child_filters') as FormArray;
    return children.length > 1 ||
      children.controls.some(i => i.get('type')?.value === FilterType.Logical || !!i.get('dim')?.value )
  }

  addFilter(formArray: FormArray) {
    formArray.push(createLogicFilterGroup(this.fb, true))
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
    return this.retainAnalyticsService.dimensionOptions;
  }
  getDimensionValueName(v: any) {
    return this.dimOptions?.find(i => i.value === v)?.label || v;
  }

  updateState() {
    console.log('UpdateState');
    this.retainAnalyticsService.updateState();
  }

  removeDimValue(i: number) {
    const value = [...(this.dimensionValueControl.value || [])];
    value.splice(i, 1)
    this.dimensionValueControl.setValue(value);
    this.updateState();
  }

  readonly FilterMode = FilterMode;
}
