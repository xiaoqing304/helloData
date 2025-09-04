import {Component, OnInit, ViewChild} from '@angular/core';
import {CommonService} from "../../../../core/services/common.service";
import {ActivatedRoute} from "@angular/router";
import {FormBuilder, FormGroup, Validators} from "@angular/forms";
import {NzNotificationService, NzTableComponent} from "ng-zorro-antd";
import {debounceTime, distinctUntilChanged, throttle} from "rxjs/operators";
import {matchStringFilterSort} from "../../../../shared/utils/form";
import {TtI18nBase} from "../../../../shared/i18n/tt-i18n.base";
import {I18nService} from "../../../../core/services/i18n.service";

@Component({
  selector: 'app-table-fields',
  templateUrl: './table-fields.component.html',
  styleUrls: ['./table-fields.component.css']
})
export class TableFieldsComponent extends TtI18nBase implements OnInit {
  @ViewChild('virtualTable') nzTableComponent: NzTableComponent;
  tableName = '';
  listOfData = [];
  viewList = [];
  private _modalVisible = false;
  formGroup: FormGroup;
  tableId: any;
  dataTypes = ["string", "boolean", "short", "int", "long", "float", "double","array"];
  searchInput = this.fb.control('');
  isEdit = false;
  submitLoading = false
  columnDetailLoading = false
  tableLoading = true

  get modalVisible () {
    return this._modalVisible
  }
  set modalVisible (val) {
    this._modalVisible = val
    if (!val) this.formGroup.reset()
  }
  constructor(
    private commonService: CommonService,
    private activatedRoute: ActivatedRoute,
    private fb: FormBuilder,
    private notification: NzNotificationService,
    protected i18nService: I18nService
  ) {
    super(i18nService)
  }

  ngOnInit() {
    this.activatedRoute.params.subscribe(params => {
      this.getTableName(params.id)
      this.fetchTableFields(params.id)
      this.tableId = +params.id
      this.formInit()
    })
  }

  formInit () {
    this.searchInput.valueChanges.pipe(
      debounceTime(300),
      distinctUntilChanged()
    ).subscribe(value => {
      this.updateList(value)
    })
    this.formGroup = this.fb.group({
      "id": [],
      "table_id": [this.tableId], //数据源的ID，必填
      "alias": ['', Validators.required], //Familiar Name，必填
      "source_name": [''], //由后端生成，形式类似于：DerivedColumn(91)
      "field_type": ['derived_column'],
      "data_type": ['', Validators.required], //字段类型，由用户主动选择，必填
      "description": [],
      "expression": ['', Validators.required], //衍生字段的计算方式：SQL表达式，必填
      "actor_key": [false],
      "time_key": [false],
      "groupable": [false],
      "aggregable": [false],
      "samples_default":[false]
    })
  }

  initDerivedColumnValue () {
    this.formGroup.patchValue({
      id: null,
      table_id: this.tableId,
      alias: '',
      source_name: '',
      field_type: 'derived_column',
      data_type: '',
      description: '',
      actor_key: false,
      time_key: false,
      groupable: true,
      aggregable: true,
      samples_default: false
    })
    this.formGroup.enable()
  }

  updateList (filterVal?: string) {
    if (!filterVal) {
      this.viewList = this.listOfData
    } else {
      this.viewList = matchStringFilterSort(this.listOfData, filterVal, i => i.alias)
    }
    setTimeout(() => {
      this.nzTableComponent.cdkVirtualScrollViewport.checkViewportSize()
      this.nzTableComponent.cdkVirtualScrollViewport.scrollToIndex(0)
    })
  }

  trackByIndex(_: number, data): number {
    return data.index;
  }

  getTableName (id) {
    this.commonService.getDatasetCache().subscribe(dataSource => {
      const tableInfo = dataSource.find(i => i.id === +id)
      if (tableInfo) {
        this.tableName = tableInfo.alias
      }
    })
  }

  cancelHandler () {
    console.log('cancel')
    this.modalVisible = false
  }

  fetchTableFields (id) {
    this.tableLoading = true
    this.commonService.getSourceTableFields(id).subscribe(list => {
      this.listOfData = list//.filter(i => ["lookup_column", "original_column", 'derived_column'].includes(i.field_type))
      this.updateList(this.searchInput.value)
      this.tableLoading = false
    }, error => {
      this.tableLoading = false
    })
  }

  getColumnInfo (id) {
    this.columnDetailLoading = true
    this.commonService.getColumnInfo(id).subscribe(value => {
      this.formGroup.patchValue(value)
      this.enableControl(value)
      this.columnDetailLoading = false
    }, error => {
      this.modalVisible = false
      this.columnDetailLoading = false
    })
  }

  showModal (data?) {
    this.isEdit = !!data
    this.formGroup.disable()
    if (data) {
      this.getColumnInfo(data.id)
    } else {
      this.initDerivedColumnValue()
    }
    this.modalVisible = true
  }

  submitForm (isEdit: boolean) {
    for (const i in this.formGroup.controls) {
      this.formGroup.controls[i].markAsDirty();
      this.formGroup.controls[i].updateValueAndValidity();
    }
    if (!this.formGroup.valid) return
    const params = this.formGroup.getRawValue()
    this.submitLoading = true
    if (isEdit) {
      this.updateColumn(params)
    } else {
      this.createDerivedColumn(params)
    }
  }

  createDerivedColumn (params) {
    this.commonService.createDerivedColumn(params).subscribe(e => {
      this.submitLoading = false
      if (!e) return
      this.modalVisible = false
      this.notification.success('创建成功', '')
      this.fetchTableFields(this.tableId)
    }, error => {
      this.notification.error('创建失败', '')
      this.submitLoading = false
    })
  }

  updateColumn (params) {
    this.commonService.updateColumn(params).subscribe(e => {
      this.submitLoading = false
      if (!e) return
      this.modalVisible = false
      this.notification.success('修改成功', '')
      this.fetchTableFields(this.tableId)
    }, error => {
      this.notification.error('修改失败', '')
      this.submitLoading = false
    })
  }

  deleteColumn (id) {
    this.commonService.deleteDerivedColumn(id).subscribe(e => {
      if (!e) return
      this.notification.success('删除成功', '')
      this.fetchTableFields(this.tableId)
    }, error => {
      this.notification.error('删除失败', '')
    })
  }

  enableControl (data) {
    let allowEditKeys = ['alias', 'description', 'groupable', 'samples_default']
    if (["byte", "short", "int", "long", "float", "double"].includes(data.data_type)) {
      allowEditKeys.push('aggregable')
    }
    if (data.field_type === 'derived_column') {
      allowEditKeys = ['alias', 'description', 'expression', 'data_type']
    }
    allowEditKeys.forEach(key => this.formGroup.get(key).enable())
  }
}
