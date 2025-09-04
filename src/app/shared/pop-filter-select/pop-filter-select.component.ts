import {Component, EventEmitter, HostBinding, Input, OnInit, Output} from '@angular/core';
import {FormArray, FormBuilder, FormGroup} from "@angular/forms";
import {TrackServerReqService} from "../../core/services/track-server-req.service";
import {Filter, FilterMode, FilterType} from "../../interface/base";
import {createFilterForm, fixFilterFormGroup, validateForm} from "../utils/form";
import {DeviceService} from "../../core/services/device.service";

@Component({
  selector: 'app-pop-filter-select',
  templateUrl: './pop-filter-select.component.html',
  styleUrls: ['./pop-filter-select.component.less']
})
export class PopFilterSelectComponent implements OnInit {

  form: FormGroup = createFilterForm(this.fb);
  private filterProp: FormGroup | Filter;
  @Input() set filter(v: FormGroup | Filter) {
    this.filterProp = v;
    this.updateForm();
  }
  @Input() filterEvents: string[]
  @Input() filterMode: FilterMode

  @Output() onChange = new EventEmitter<{cancel?: boolean;valid: boolean, data: Filter | null}>()
  @HostBinding('class.is-mobile') get isMobile () {
    return this.deviceService.isMobile
  }
  constructor(
    private deviceService: DeviceService,
    private tsr: TrackServerReqService,
    private fb: FormBuilder
  ) { }

  get tableId() {
    return String(this.tsr.currentApp.factTableId)
  }

  ngOnInit(): void {
  }

  updateForm() {
    this.form = createFilterForm(this.fb);
    const filterValue: Filter = this.filterProp instanceof FormGroup ? this.filterProp.getRawValue() : this.filterProp;
    console.log(filterValue, 39)
    fixFilterFormGroup(this.fb, this.form, filterValue);
    if (filterValue?.type === FilterType.Logical && !filterValue.child_filters.length) {
      (this.form.get('child_filters') as FormArray).push(createFilterForm(this.fb))
    }
    this.form.reset(JSON.parse(JSON.stringify(filterValue)));
  }

  onClickOk() {
    validateForm(this.form).subscribe(v => {

      const value = this.form.getRawValue();
      if (!v) {
        this.onChange.emit({valid: false, data: value})
        return;
      }
      if (this.filterProp instanceof FormGroup) {
        fixFilterFormGroup(this.fb, this.filterProp, value)
        this.filterProp.patchValue(value)
      }
      this.onChange.emit({valid: true, data: value});
    })

  }
  onClickCancel() {
    this.onChange.emit({cancel: true, valid: false, data: null})
  }

  readonly FilterType = FilterType;
  readonly Infinity = Infinity;

  addOuterFilter() {
    const currentValue = this.form.getRawValue();
    const values: Filter = {type: FilterType.Logical, operator: 'and', child_filters: [currentValue, {type: FilterType.Compare}]}
    fixFilterFormGroup(this.fb, this.form, values);
    this.form.patchValue(values);
  }
}
