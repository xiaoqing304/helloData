import {Component, HostBinding, OnInit} from '@angular/core';
import {EventAnalyticsService} from "../event-analytics.service";
import {FormArray, FormBuilder, FormGroup} from "@angular/forms";
import {EventAnalysisFieldFunc} from "../../../../interface/query";
import {CdkDragDrop, moveItemInArray} from "@angular/cdk/drag-drop";
import {EventFieldsService} from "../../event-fields.service";
import {Filter, FilterMode, FilterType} from "../../../../interface/base";
import {fixFilterFormGroup, isNonEmptyFilterForm} from "../../../../shared/utils/form";
import {DeviceService} from "../../../../core/services/device.service";

@Component({
  selector: 'app-event-analytic-form',
  templateUrl: './event-analytic-form.component.html',
  styleUrls: ['./event-analytic-form.component.less']
})
export class EventAnalyticFormComponent implements OnInit {

  labels$ = this.eventFieldsService.getBusinessLabelList()
  EventAnalysisFieldFunc = EventAnalysisFieldFunc;
  funcs = Object.keys(EventAnalysisFieldFunc);
  @HostBinding('class.is-mobile') get isMobile () {
    return this.deviceService.isMobile
  }
  constructor(
    private fb: FormBuilder,
    private deviceService: DeviceService,
    private eventFieldsService: EventFieldsService,
    private eventAnalyticsService: EventAnalyticsService
  ) { }

  get form() {
    return this.eventAnalyticsService.form;
  }

  get events() {
    return this.form.get('events') as FormArray;
  }
  get dimension() {
    return this.form.get('dimension') as FormArray;
  }
  get crowds() {
    return this.form.get('crowds') as FormArray;
  }

  get eventFieldsNames() {
    return this.eventAnalyticsService.getEvents()
  }

  get globalFilter() {
    return this.form.get('filters.filter') as FormGroup
  }

  ngOnInit(): void {
  }

  hasFilterChild(item: any) {
    const children = item.get('child_filters') as FormArray;
    return children?.length > 1 ||
      children?.controls.some(i => i.get('type')?.value === FilterType.Logical || !!i.get('dim')?.value )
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

  getItemFilterForm(item) {
    return item.get('filter') as FormGroup | null
  }
  isNonEmptyFilterForm(f: FormGroup) {
    return isNonEmptyFilterForm(f)
  }

}
