import {Component, Input, OnInit} from '@angular/core';
import {FormArray, FormBuilder, FormGroup, Validators} from "@angular/forms";
import {TtI18nBase} from "../../../../../../shared/i18n/tt-i18n.base";
import {I18nService} from "../../../../../../core/services/i18n.service";

@Component({
  selector: 'app-retention-params',
  templateUrl: './retention-params.component.html',
  styleUrls: ['./retention-params.component.css']
})
export class RetentionParamsComponent extends TtI18nBase implements OnInit {

  @Input() group: FormGroup;
  form: FormGroup;

  constructor(
    protected i18nService: I18nService,
    private fb: FormBuilder
  ) {
    super(i18nService);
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
      parent.setControl('retention_param', this.form);
      this.form.setParent(parent);
    } else {
      this.form = form;
    }
  }

  formatter = (value: number) => value > 0 ? `第 ${value}` : '';
  parser = (value: string) => value.replace('第 ', '');
}
