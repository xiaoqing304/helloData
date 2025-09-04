import {Component, Input, OnDestroy, OnInit} from '@angular/core';
import {FormBuilder, FormControl, FormGroup, Validators} from "@angular/forms";
import {TableType} from "../../../../../interface/database";

@Component({
  selector: 'app-fact-form-group',
  templateUrl: './fact-form-group.component.html',
  styleUrls: ['./fact-form-group.component.less']
})
export class FactFormGroupComponent implements OnInit, OnDestroy {

  @Input() parentForm: FormGroup;
  formGroup = this.fb.group({
    "alias": ['', Validators.required],
    "type": [TableType.Fact, Validators.required],
    "dt_column": [null, Validators.required],
    "json_columns": [[], Validators.required],
    "sort_columns": [[], Validators.required],
    "actor_columns": [[], Validators.required],
    "timestamp_column": [null, Validators.required],
    "event_column": [null, Validators.required],
    "bucket_num": [1200, (control: FormControl) => Validators.required(control) || (control && control.parent && !Number.isInteger(control.value / control.parent.get('file_num').value) ? {error: true} : null) ],
    "file_num": [600, (control: FormControl) => Validators.required(control) || (control && !Number.isInteger(control.value) ? {error: true} : null)],
    "wiki_url": ['', Validators.pattern(new RegExp('https?://[-A-Za-z0-9+&@#/%?=~_|!:,.;]+[-A-Za-z0-9+&@#/%=~_|]'))],
    "comment": ['', Validators.required],
  })

  constructor(
    private fb: FormBuilder
  ) { }

  ngOnInit(): void {
    this.parentForm.setControl('form', this.formGroup);
    this.formGroup.setParent(this.parentForm);
  }

  ngOnDestroy() {
    this.formGroup.removeControl('form');
  }
}
