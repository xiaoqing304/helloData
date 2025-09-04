import {Component, Input, OnInit, QueryList, ViewChildren} from '@angular/core';
import {FormBuilder, FormGroup, Validators} from "@angular/forms";
import {debounceTime, distinctUntilChanged} from "rxjs/operators";
import {TtI18nBase} from "../../../i18n/tt-i18n.base";
import {I18nService} from "../../../../core/services/i18n.service";
import {CommonService} from "../../../../core/services/common.service";
import {NzMessageService, NzModalService, NzNotificationService, NzTableComponent} from "ng-zorro-antd";
import {TextRunResultComponent} from "./text-run-result/text-run-result.component";
import {CdkVirtualScrollViewport} from "@angular/cdk/scrolling";

interface ExpRecord {
  exp: string;
  res: any;
  loading: boolean;
  type: 'expression' | 'ck_expression'
}

@Component({
  selector: 'app-table-field-form',
  templateUrl: './table-field-form.component.html',
  styleUrls: ['./table-field-form.component.less']
})
export class TableFieldFormComponent extends TtI18nBase implements OnInit {
  @Input() tableId: number;
  @Input() fieldId: number;
  private filedInfo: any;
  columnDetailLoading = false
  submitLoading = false
  formGroup: FormGroup;
  dataTypes = ["string", "boolean", "short", "int", "long", "float", "double","array"];
  expHistory = {
    list: [] as ExpRecord[],
    active: null as ExpRecord
  }
  ckExpHistory = {
    list: [] as ExpRecord[],
    active: null as ExpRecord
  }

  @ViewChildren(CdkVirtualScrollViewport) scrollViews: QueryList<CdkVirtualScrollViewport>
  constructor(
    private fb: FormBuilder,
    private notification: NzNotificationService,
    private messageService: NzMessageService,
    private nzModalService: NzModalService,
    private commonService: CommonService,
    protected i: I18nService
  ) {
    super(i);
  }

  ngOnInit(): void {
    this.formInit()
    this.getColumnInfo(this.fieldId);
  }

  declare hideModal:(status: 'SUCCESS' | 'FAILED' | 'CANCEL') => void;

  formInit () {
    this.formGroup = this.fb.group({
      "id": [],
      "table_id": [this.tableId], //数据源的ID，必填
      "alias": ['', Validators.required], //Familiar Name，必填
      "source_name": [''], //由后端生成，形式类似于：DerivedColumn(91)
      "field_type": ['derived_column'],
      "data_type": ['', Validators.required], //字段类型，由用户主动选择，必填
      "description": [],
      "expression": ['', Validators.required], //衍生字段的计算方式：SQL表达式，必填
      "ck_expression": [''],
      "actor_key": [false],
      "time_key": [false],
      "groupable": [false],
      "aggregable": [false],
      "samples_default":[false]
    })
  }

  getColumnInfo (id) {
    if (!id) {
      return;
    }
    this.columnDetailLoading = true
    this.commonService.getColumnInfo(id).subscribe(value => {
      this.filedInfo = value;
      this.formGroup.disable();
      this.formGroup.patchValue(value)
      this.enableControl(value)
      this.columnDetailLoading = false
    }, error => {
      this.hideModal('FAILED');
      this.columnDetailLoading = false
    })
  }

  enableControl (data) {
    const allowEditKeys = ['alias', 'description', 'groupable'];
    if (data.field_type === 'derived_column') {
      allowEditKeys.push('expression', 'ck_expression', 'data_type');
    } else {
      allowEditKeys.push('samples_default')
    }
    if (["byte", "short", "int", "long", "float", "double"].includes(data.data_type)) {
      allowEditKeys.push('aggregable')
    }
    allowEditKeys.forEach(key => this.formGroup.get(key).enable())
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
      this.updateColumn({...this.filedInfo, ...params})
    } else {
      this.createDerivedColumn(params)
    }
  }

  createDerivedColumn (params) {
    this.commonService.createDerivedColumn(params).subscribe(e => {
      this.submitLoading = false
      if (!e) return
      this.hideModal('SUCCESS');
      this.notification.success('创建成功', '')
    }, error => {
      this.notification.error('创建失败', '')
      this.submitLoading = false
    })
  }

  updateColumn (params) {
    this.commonService.updateColumn(params).subscribe(e => {
      this.submitLoading = false
      if (!e) return
      this.hideModal('SUCCESS');
      this.notification.success('修改成功', '')
    }, error => {
      this.notification.error('修改失败', '')
      this.submitLoading = false
    })
  }

  createCkExp() {
    const {expression, data_type} = this.formGroup.getRawValue();
    if(!data_type) {
      this.messageService.error('请填写数据类型');
      return;
    }
    if(!expression) {
      this.messageService.error('请填写SQL表达式');
      return;
    }
    const loading = this.messageService.loading('loading', {nzDuration: 0})
    this.commonService.createCkExpression({expression, data_type, table_id: this.tableId})
      .subscribe((ck_expression: string = '') => {
        this.messageService.remove(loading.messageId);
        this.formGroup.patchValue({ck_expression})
    }, err => {
        this.messageService.remove(loading.messageId);
      })
  }
  runExp(type: 'expression' | 'ck_expression') {
    const data = this.formGroup.getRawValue();
    if(!data[type]?.trim()) {
      this.messageService.error('请填写表达式');
      return;
    }
    if(!data.data_type) {
      this.messageService.error('请填写数据类型');
      return;
    }
    const item: ExpRecord = {exp: data[type], res: '', loading: true, type};
    if (type === 'expression') {
      this.expHistory.list = [item, ...this.expHistory.list];
    } else {
      this.ckExpHistory.list = [item, ...this.ckExpHistory.list];
    }
    setTimeout(() => this.scrollViews.toArray().forEach(i => i.checkViewportSize()));
    this.commonService.testRunExpression({[type]: data[type].trim(), data_type: data.data_type, table_id: +this.tableId})
      .subscribe((res: any) => {
        item.res = res;
        item.loading = false;
        if (type === 'expression') {
          this.expHistory.active = item;
        } else {
          this.ckExpHistory.active = item;
        }
      }, err => {
        item.loading = false;
        this.messageService.success('失败');
      })
  }

  setActive(data: any, item: any) {
    data.active = item;
    this.formGroup.patchValue({[item.type]: item.exp});
  }
}
