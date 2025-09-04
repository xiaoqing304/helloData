import {Component, OnInit, Input, ViewChild, OnChanges, SimpleChanges} from '@angular/core';
import {FormBuilder, Validators} from "@angular/forms";
import {Calculation} from "../../../../interface/track-meta";
import {TrackServerReqService} from 'src/app/core/services/track-server-req.service';
import {validateForm} from "../../../../shared/utils/form";
import {map} from "rxjs/operators";

@Component({
  selector: 'app-calculation-info',
  templateUrl: './calculation-info.component.html',
  styleUrls: ['./calculation-info.component.less']
})
export class CalculationInfoComponent implements OnInit, OnChanges {
  info: Partial<Calculation> = {
    name: '',
    description: '',
    display_param: {
      format: 'number'
    },
    table_id: this.tsr.currentApp.factTableId,
    metric_type: 'composite_metric',
    labelId: []
  };
  @Input() metric: Calculation;
  @Input() business;
  @Input() isCopy:boolean

  constructor(
    private fb: FormBuilder,
    private tsr: TrackServerReqService,
  ) {

  }
  form = this.fb.group({
    id: [null],
    name:  ['',Validators.required],
    table_id: [this.tsr.currentApp.factTableId],
    description:  [''],
    labelId: [[]],
    display_param: this.fb.group({
      format: ['number']
    }),
    metric_type: ['composite_metric']
  })

  ngOnInit(): void {

  }

  ngOnChanges(changes: SimpleChanges) {
    if (changes.hasOwnProperty('metric') ) {
      this.resetForm(this.metric);
    }
  }

  submit() {
    return validateForm(this.form).pipe(map(v => {
      if (v) {
        const res = this.form.value
        return res
      } else {
        return false
      }
    }))
  }

  getParams() {
    const {labelId, ...values} = this.form.getRawValue();
    values.labelId = labelId?.map(i => i.labelId) || []
    return values;
  }
  resetForm(params?: Calculation) {
    let values = JSON.parse(JSON.stringify(this.info)) as any;
    if (params) {
      values = this.isCopy ? {...params,name:''}: {...params};
      const label = values.labelId = params.labelId?.map(i => ({labelId: i}));
      this.tsr.getBusinessLabels().subscribe(list => {
        label.forEach(i => {
          const exit = list.find(ii => ii.labelId === i.labelId);
          if (exit) Object.assign(i, exit);
        })
      })
    }
    this.form.reset(values);
  }

  saveTag(v) {
    console.log(this.business, v, 49)
    this.form.patchValue({labelId: v.checkList})
  }
  deleteTag(v) {
    const index  = this.form.value.labelId.findIndex(x => x.lableId === v.labelId)
    this.form.value.labelId.splice(index, 1)
    this.form.patchValue({labelId: [...this.form.value.labelId]})
  }


}
