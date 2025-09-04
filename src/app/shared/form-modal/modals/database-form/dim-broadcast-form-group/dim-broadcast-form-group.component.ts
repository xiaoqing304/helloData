import {Component, Input, OnDestroy, OnInit} from '@angular/core';
import {FormBuilder, FormControl, FormGroup, Validators} from "@angular/forms";
import {TableType} from "../../../../../interface/database";

@Component({
  selector: 'app-dim-broadcast-form-group',
  templateUrl: './dim-broadcast-form-group.component.html',
  styleUrls: ['./dim-broadcast-form-group.component.less']
})
export class DimBroadcastFormGroupComponent implements OnInit, OnDestroy {

  @Input() parentForm: FormGroup;
  formGroup = this.fb.group({
    "alias": ['', Validators.required],
    "type": [TableType.DimLatest, Validators.required],
    "derive_sql": ['', Validators.required],
    "actor_columns": [[], Validators.required],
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
