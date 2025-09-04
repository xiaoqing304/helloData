import { Component, OnInit, Input } from '@angular/core';
import {FormArray, FormBuilder, FormGroup, Validators} from "@angular/forms";

@Component({
  selector: 'app-retention-params',
  templateUrl: './retention-params.component.html',
  styleUrls: ['./retention-params.component.less']
})
export class RetentionParamsComponent implements OnInit {

  @Input() group: FormGroup;
  form: FormGroup;

  constructor(
    private fb: FormBuilder
  ) {
  }

  ngOnInit(): void {
    this.initForm();
  }

  initForm() {
    const form = this.group.get('drill_state.retention_param') as FormGroup;
    if (!form) {
      this.form = this.fb.group({
        end_action_offset: [1, Validators.required],
        end_action_time_window: ['day', Validators.required]
      })
      const parent = this.group.get('drill_state') as FormGroup;
      if(parent) {
        parent.setControl('retention_param', this.form);
        this.form.setParent(parent);
      }
    } else {
      this.form = form;
    }
  }

  formatter = (value: number) => value > 0 ? `第 ${value}` : '';
  parser = (value: string) => value.replace('第 ', '');

}
