import {Component, Input, OnInit} from '@angular/core';
import {CommonService} from "../../../../../core/services/common.service";
import {NzMessageService} from "ng-zorro-antd";
import {validByDataType} from "../../../../../shared/utils/form";
import {TtI18nBase} from "../../../../../shared/i18n/tt-i18n.base";
import {I18nService} from "../../../../../core/services/i18n.service";

interface ItemData {
  value: string;
  desc: string;
}

const NEW_KEY = 'ɵɵ_NEW_ɵɵ'

@Component({
  selector: 'app-fields-values',
  templateUrl: './fields-values.component.html',
  styleUrls: ['./fields-values.component.less']
})
export class FieldsValuesComponent extends TtI18nBase implements OnInit {
  editCache: { [key: string]: { edit: boolean; valid: boolean, data: ItemData, errors?: {[k: string]: boolean} } } = {};
  listOfData: ItemData[] = [];
  filteredData: ItemData[] = [];
  private id: number
  @Input() tableId: number;
  @Input() dataType: string;
  @Input() set columnId (v: number) {
    if (v && this.id !== v) {
      this.fetchValues(v)
    }
    this.id = v;
  };get columnId () {
    return this.id;
  }
  newIdx = 0;
  searchVal = ''

  constructor(
    private commonService: CommonService,
    private nzMessageService: NzMessageService,
    protected i18nService: I18nService
  ) {
    super(i18nService)
  }

  filterData() {
    this.filteredData = this.listOfData.filter(i => i.value.includes(this.searchVal) || this.isNewKey(i.value));
  }

  createNewKey() {
    return NEW_KEY + this.newIdx++;
  }
  isNewKey(k: string) {
    return k.startsWith(NEW_KEY);
  }

  refresh(): void {
    const req = this.commonService.refreshFieldValue({table_id: this.tableId, column_id: this.columnId})
    req.subscribe(v => {
      this.fetchValues(this.columnId);
      this.nzMessageService.success('操作成功')
    }, error => {
      this.nzMessageService.error('操作失败')
    })
  }

  newRow() {
    const newKey = this.createNewKey();
    this.listOfData.unshift({
      value: newKey,
      desc: ''
    })
    this.editCache[newKey] = {
      edit: true,
      valid: true,
      data: {value: '', desc: ''}
    }
    this.filterData();
  }

  startEdit(data: ItemData): void {
    this.editCache[data.value].edit = true;
    this.editCache[data.value].data = {...data};
  }

  cancelEdit(data: ItemData): void {
    if (this.isNewKey(data.value)) {
      const idx = this.listOfData.indexOf(data);
      this.listOfData.splice(idx, 1);
      this.editCache[data.value] = null;
      this.filterData();
      return;
    }
    this.editCache[data.value] = {
      data: { ...data },
      valid: true,
      edit: false
    };
  }

  saveEdit(data: ItemData): void {
    if (!this.validate(data)){
      return
    }
    const originVal = data.value;
    Object.assign(data, this.editCache[data.value].data);
    this.editCache[originVal].edit = false;
    if (data.value !== originVal) {
      this.editCache[data.value] = {...this.editCache[originVal]};
      this.editCache[originVal] = null;
    }
    let req;
    if (this.isNewKey(originVal)) {
      req = this.commonService.addFieldValue({id: this.columnId, ...data})
    } else {
      req = this.commonService.updateFieldValue({id: this.columnId, ...data})
    }
    req.subscribe(v => {
      this.nzMessageService.success('操作成功')
    }, error => {
      this.nzMessageService.error('操作失败')
    })
  }

  validate(data: ItemData) {
    const errors: {[k: string]: boolean} = {}
    const inputVal = this.editCache[data.value].data.value;
    if (!inputVal) {
      errors.required = true;
      this.editCache[data.value].errors = errors;
      return this.editCache[data.value].valid = false;
    }
    const exist = this.listOfData.find(i => i.value === inputVal);
    if (exist && exist !== data) {
      errors.repeat = true;
    }
    const typeError = validByDataType([inputVal], this.dataType);
    if (typeError) {
      Object.assign(errors, typeError)
    }
    this.editCache[data.value].errors = errors;
    return this.editCache[data.value].valid = !Object.keys(errors).length
  }

  deleteValue(data: ItemData) {
    return this.commonService.delFieldValue(this.columnId, data.value).subscribe(v => {
      this.nzMessageService.success('操作成功')
      this.fetchValues(this.columnId);
    }, e => {
      this.nzMessageService.error('操作失败')
    })
  }

  updateEditCache(): void {
    this.listOfData.forEach(item => {
      this.editCache[item.value] = {
        edit: false,
        valid: true,
        data: { ...item }
      };
    });
  }

  fetchValues(id: number) {
    this.commonService.getFieldValues(this.tableId, id).subscribe(v => {
      this.listOfData = v;
      this.updateEditCache();
      this.filterData()
    })
  }

  ngOnInit(): void {
  }
}
