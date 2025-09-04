import {Component, Input, OnInit} from '@angular/core';
import {FormBuilder, Validators} from "@angular/forms";
import {CommonService} from "../../../../../core/services/common.service";
import {map, mergeMap, tap} from "rxjs/operators";
import {TableField} from "../../../../../interface/base";
import {validateForm} from "../../../../utils/form";
import {throwError} from "rxjs";
import {MetaService} from "../../../../../core/services/meta.service";

@Component({
  selector: 'app-link-lookup',
  templateUrl: './link-lookup.component.html',
  styleUrls: ['./link-lookup.component.less']
})
export class LinkLookupComponent implements OnInit {

  loading = true;
  formGroup = this.fb.group({
    left: [null, Validators.required],
    right: [null, Validators.required],
    left_join_on: [null, Validators.required],
    right_join_on: [null, Validators.required],
    prefix: ['', Validators.required],
  });
  dataset = this.commonService.getDatasetCache()
    .pipe(map(v => v.filter(i => i.type === '行为表')), tap(v => this.loading = false));
  dimsDataset = this.commonService.getDatasetCache(true).pipe(map(v => v.filter(i => i.type !== '行为表')));
  funcs = [(t: TableField) => t.field_type === 'original_column']
  @Input() leftId: number;
  constructor(
    private fb: FormBuilder,
    private commonService: CommonService,
    private metaService: MetaService
  ) { }

  ngOnInit(): void {
    this.formGroup.patchValue({left: this.leftId});
  }

  submit() {
    return validateForm(this.formGroup).pipe(mergeMap(v => {
      if (!v) {
        return throwError('Form invalid');
      }
      const values = this.formGroup.getRawValue();
      values.left_join_on = values.left_join_on.id;
      values.right_join_on = values.right_join_on.id;
      return this.metaService.linkLookupTable(values);
    }))
  }
}
