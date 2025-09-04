import {Component, EventEmitter, HostBinding, Input, OnInit, Output} from '@angular/core';
import {FormBuilder, FormControl, FormGroup, Validators} from "@angular/forms";
import {timestamp2Date} from "../../../../../shared/utils/unit";
import {CommonService} from "../../../../../core/services/common.service";
import {Dataset} from "../../../../../interface/base";
import {dateRangeValidator, timeValidator, validateForm} from "../../../../../shared/utils/form";
import * as moment from "moment";
import { DeviceService } from 'src/app/core/services/device.service';

@Component({
  selector: 'app-dashboard-form',
  templateUrl: './dashboard-form.component.html',
  styleUrls: ['./dashboard-form.component.less']
})
export class DashboardFormComponent implements OnInit {

  form = this.fb.group({
    filter_table_id: this.fb.control(null),
    start: [null, timeValidator],
    end: [null, timeValidator],
    time_compare: [null],
    child_filters: this.fb.array([])
  }, {validators: control => this.checkTimeError(control as FormGroup)});
  datasetList: Dataset[] = [];
  private ids: number[] = [];
  @Input() set datasetIds (v: number[]) {
    if (this.ids !== v) {
      this.ids = v;
      if (v?.length) {
        this.form.patchValue({filter_table_id: v[0]})
      }
      this.getDatasetList();
    }
  };
  @Output() onSubmit = new EventEmitter()
  @HostBinding('class.is_mobile') get isMobile () {
    return this.deviceService.isMobile;
  }
  constructor(
    private fb: FormBuilder,
    private commonService: CommonService,
    private deviceService: DeviceService,
  ) { }

  ngOnInit(): void {
  }

  dateSetDateRange() {
    try {
      const table = this.form.get('filter_table_id')?.value;
      const extInfo = this.datasetList.find(ii => ii.id === table).ext_info;
      const obj = JSON.parse(extInfo)
      return obj.start_time + (obj.end_time ? ' ~ ' + obj.end_time : '至今');
    } catch (e) {
      return null
    }
  }

  getDatasetList() {
    this.commonService.getDatasetCache().subscribe(v => {
      this.datasetList = this.ids.map(i => v.find(ii => ii.id === i)).filter(i => i);
    })
  }

  submit() {
    validateForm(this.form).subscribe(v => {
      if (v) {
        this.onSubmit.emit(this.form.getRawValue());
      }
    })
  }

  clear() {
    this.form.reset();
    this.onSubmit.emit();
  }

  checkTimeError(control: FormGroup) {
    if (!control) return;
    const start = control.get('start')?.value?.time;
    const end = control.get('end')?.value?.time;
    const table = control.get('filter_table_id')?.value;
    if (start && end && table) {
      return dateRangeValidator(start, end, this.datasetList.find(ii => ii.id === table))
    }
  }
}
