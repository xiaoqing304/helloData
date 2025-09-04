import { CdkDragDrop, moveItemInArray } from '@angular/cdk/drag-drop';
import { Component, OnInit } from '@angular/core';
import { FormArray, FormControl, FormGroup } from '@angular/forms';
import { DeviceService } from 'src/app/core/services/device.service';
import { TrackServerReqService } from 'src/app/core/services/track-server-req.service';
import { FilterMode, FilterType, TableField } from 'src/app/interface/base';
import { getDimensionType } from 'src/app/shared/utils/dictionary';
import { PathAnalyticsService } from '../path-analytics.service';

@Component({
  selector: 'app-path-form',
  templateUrl: './path-form.component.html',
  styleUrls: ['./path-form.component.less']
})
export class PathFormComponent implements OnInit {
  filterFns = [(t: TableField) => (t.data_type !== 'double' && t.groupable) || ['metric', 'funnel'].includes(getDimensionType(t.field_type))]

  constructor(
     private pathAnalyticsService :PathAnalyticsService,
     private tsr :TrackServerReqService,
     private deviceService:DeviceService
  ) {
    
   }

  get form() {
    return this.pathAnalyticsService.form
  }

  get table(){
    return this.tsr.currentApp.factTableId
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
    return this.pathAnalyticsService.getEvents()
  }

  get isMobile(){
    return  this.deviceService.isMobile;
  }
  ngOnInit(): void {
    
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


  removeDimValue(i: number) {
    const value = [...(this.dimensionValueControl.value || [])];
    value.splice(i, 1)
    this.dimensionValueControl.setValue(value);
  }

  readonly FilterMode = FilterMode;

}
