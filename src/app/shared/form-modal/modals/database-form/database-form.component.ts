import {Component, Input, OnDestroy, OnInit} from '@angular/core';
import {FormBuilder, FormGroup, Validators} from "@angular/forms";
import {TableInfo, TableType} from "../../../../interface/database";
import {animate, query, state, style, transition, trigger} from "@angular/animations";
import {validateForm} from "../../../utils/form";
import {MetaService} from "../../../../core/services/meta.service";
import {mergeMap, tap} from "rxjs/operators";
import {Observable, throwError} from "rxjs";

@Component({
  selector: 'app-database-form',
  templateUrl: './database-form.component.html',
  styleUrls: ['./database-form.component.less'],
  animations: [
    trigger('wShow', [
      // todo
    ])
  ]
})
export class DatabaseFormComponent implements OnInit {

  loading = false;
  TableType = TableType;
  formGroup: FormGroup = this.fb.group({
    "type": [null, Validators.required],
    "table_name": [null, Validators.required],
  });
  private tableInfo: TableInfo;

  @Input() formType: TableType = TableType.Fact;
  @Input() tableId: number;

  constructor(
    private fb: FormBuilder,
    private metaService: MetaService
  ) {
  }

  ngOnInit(): void {
    if (this.tableId) {
      this.getTableInfo();
    }
  }

  showDetailForm() {
    const value = this.formGroup?.getRawValue();
    return value && value.type && value.table_name;
  }

  submit(): Observable<any> {
    if (this.loading) {
      return throwError('Form invalid');
    }
    return validateForm(this.formGroup).pipe(
      mergeMap(v => {
        if (!v) {
          return throwError('Form invalid');
        }
        const {form, ...others} = this.formGroup.getRawValue();
        const params = {...form, ...others};
        console.log(params);
        return this.tableId ?
          this.metaService.updateTableInfo({...this.tableInfo, ...params}) :
          this.metaService.createTable(params);
      }),
      tap(v => this.tableId && this.metaService.clearTableInfoCache(this.tableId))
    )
  }

  getTableInfo() {
    this.loading = true;
    this.metaService.getTableInfo(this.tableId).subscribe(v => {
      if (!v) {
        this.loading = false;
        return;
      }
      this.tableInfo = v;
      const {type, table_name, ...form} = v;
      this.formGroup.patchValue({type, table_name});
      setTimeout(() => {
        this.formGroup.patchValue({form});
        this.formGroup.disable();
        this.formGroup.get('form.alias').enable();
        this.formGroup.get('form.wiki_url').enable();
        this.formGroup.get('form.comment').enable();
        this.formGroup.get('form.derive_sql')?.enable();
      })
      this.loading = false;
    })
  }
}
