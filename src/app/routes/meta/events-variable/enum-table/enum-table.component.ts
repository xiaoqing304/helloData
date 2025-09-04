import { Component, OnInit } from '@angular/core';
import { FormBuilder, FormGroup, Validators } from '@angular/forms';
import { ColumnCfg } from 'src/app/shared/common-table/common-table.component';

@Component({
  selector: 'app-enum-table',
  templateUrl: './enum-table.component.html',
  styleUrls: ['./enum-table.component.less']
})
export class EnumTableComponent implements OnInit {
  enumList = []
  showModal = false
  formGroup:FormGroup
  loading = false;
  defaultShowKey = ['enumName','enumType', 'enumValue','comment'];
  checkedItems = [];
  columns: ColumnCfg[] = [
    {key: 'enumName', name: '名称', ellipsis: true,},
    {key: 'enumType', name: '类型', },
    {key: 'enumValue', name: '枚举值'},
    {key: 'comment', name: '备注'},
  ]
  constructor(
    private fb:FormBuilder
  ) { }

  ngOnInit(): void {
    this.formGroupInit()
  }

  formGroupInit(){
    this.formGroup = this.fb.group({
      enumName: ['', Validators.required],
    })
  }

  createEnum(){
     this.showModal = true
  }

  enumSubmit(){
    
  }

}
