import { CdkDragDrop, moveItemInArray } from '@angular/cdk/drag-drop';
import { Component, OnInit } from '@angular/core';
import { FormArray, FormGroup } from '@angular/forms';
import { Subscription } from 'rxjs';
import { FieldCategory, FilterMode, FilterType, TableField } from 'src/app/interface/base';
import { tableFieldCompareWith } from 'src/app/shared/utils/form';
import { EventFieldsService } from '../../event-fields.service';
import {IntervalAnalyticsService} from '../interval-analytics.service';
@Component({
  selector: 'app-interval-form',
  templateUrl: './interval-form.component.html',
  styleUrls: ['./interval-form.component.less']
})
export class IntervalFormComponent implements OnInit {

  filterFn = (v: TableField) => true;
  eventList: TableField[] = [];
  evSub: Subscription = this.eventFieldsService.getEventFields().subscribe(v => this.updateFilterFunc(v))

  constructor(
    private intervalAnalyticsService:IntervalAnalyticsService,
    private eventFieldsService: EventFieldsService,
  ) { }

  get form() {
    return this.intervalAnalyticsService.form;
  }
  get groupBy() {
    return this.form.get('groupBy') as FormGroup;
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
    return this.intervalAnalyticsService.getEvents()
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


  ngOnInit(): void {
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

  drop(event: CdkDragDrop<any[]>, arr: FormArray) {
    moveItemInArray(
      arr.controls,
      event.previousIndex,
      event.currentIndex
    );
    arr.patchValue(arr.controls.map(i => i.value))
  }

  readonly FilterMode = FilterMode;
}
