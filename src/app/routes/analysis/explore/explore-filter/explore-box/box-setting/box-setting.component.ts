import {Component, Input, OnInit} from '@angular/core';
import {Form, FormArray, FormBuilder, FormControl, FormGroup, Validators} from "@angular/forms";
import {measureDimsRequired} from "../../../../../../shared/utils/form";
import {Func, TableField} from "../../../../../../interface/base";
import {isNumberType} from "../../../../../../shared/utils/unit";
import {getDimensionType} from "../../../../../../shared/utils/dictionary";
import {TtI18nBase} from "../../../../../../shared/i18n/tt-i18n.base";
import {I18nService} from "../../../../../../core/services/i18n.service";

@Component({
  selector: 'app-box-setting',
  templateUrl: './box-setting.component.html',
  styleUrls: ['./box-setting.component.less']
})
export class BoxSettingComponent extends TtI18nBase implements OnInit {

  @Input() group: FormGroup;
  boxSetting: FormGroup;
  funcs = [(i: TableField) => (i.aggregable && isNumberType(i.data_type)) || ['funnel', 'metric'].includes(getDimensionType(i.field_type))]
  constructor(
    protected i18nService: I18nService,
    private fb: FormBuilder
  ) {
    super(i18nService)
  }

  ngOnInit(): void {
    const boxSetting = this.group.get('drill_state.box_setting') as FormGroup;
    if (boxSetting) {
      this.boxSetting = boxSetting
    } else {
      this.boxSetting = this.fb.group({
        dim: [null, Validators.required],
        min: [5, this.createRangeValidator('', 'low')],
        low: [25, this.createRangeValidator('min', 'center')],
        center: [50, this.createRangeValidator('low', 'high')],
        high: [75, this.createRangeValidator('center', 'max')],
        max: [95, this.createRangeValidator('high', '')],
        avg: [false]
      });
      (this.group.get('drill_state') as FormGroup).setControl('box_setting', this.boxSetting);
      this.boxSetting.setParent((this.group.get('drill_state') as FormGroup));
    }
  }

  createRangeValidator(minKey: string, maxKey: string) {
    return (control: FormControl) => {
      const errs = Validators.required(control)
      if (errs) {
        return errs;
      }
      if (minKey && control && control.parent && control.value <= control.parent.get(minKey).value) {
        return {rangeError: true}
      }
      if (maxKey && control && control.parent && control.value >= control.parent.get(maxKey).value) {
        return {rangeError: true}
      }
    }
  }
}
