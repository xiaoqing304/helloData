import {
  ChangeDetectionStrategy, ChangeDetectorRef,
  Component,
  EventEmitter,
  Input,
  OnChanges,
  OnInit,
  Output,
  SimpleChanges
} from '@angular/core';
import {MetaService} from "../../../../../core/services/meta.service";
import {FieldCategoryInfo, TableInfo} from "../../../../../interface/database";
import {sortByKey} from "../../../../../shared/utils/matchSort";
import {CdkDragDrop, moveItemInArray} from "@angular/cdk/drag-drop";
import {isBlank} from "../../../../../shared/utils/unit";
import {NzMessageService} from "ng-zorro-antd";
import {TableField} from "../../../../../interface/base";
import {isRealColumn} from "../../../../../shared/utils/dictionary";
import {CommonService} from "../../../../../core/services/common.service";
import {FormModalService} from "../../../../../shared/form-modal/form-modal.service";

@Component({
  changeDetection: ChangeDetectionStrategy.OnPush,
  selector: 'app-table-categories-list',
  templateUrl: './table-categories-list.component.html',
  styleUrls: ['./table-categories-list.component.less']
})
export class TableCategoriesListComponent implements OnInit, OnChanges {

  categories: FieldCategoryInfo[] = [];
  originValue: string;
  editId: number;
  tableInfo: TableInfo;
  overItem: FieldCategoryInfo;
  @Input() inDragField: TableField;
  @Input() tableId: number;
  @Input() activeId: number;
  @Output() activeIdChange = new EventEmitter<number>();
  @Output() fieldUpdated = new EventEmitter();
  constructor(
    private commonService: CommonService,
    private formModalService: FormModalService,
    private metaService: MetaService,
    private nzMessageService: NzMessageService,
    private cdr: ChangeDetectorRef
  ) { }

  ngOnInit(): void {
  }

  get isSuperman() {
    return this.commonService.isSuperman();
  }
  get allowDrop() {
    return this.inDragField && isRealColumn(this.inDragField.field_type);
  }

  ngOnChanges(changes: SimpleChanges) {
    if (changes.hasOwnProperty('tableId') && changes.tableId.currentValue) {
      this.getCategories();
    }
  }
  isEntity(cate) {
    return this.formModalService.isEntity(cate.id.toString()) && cate.name !== '计算指标'
  }
  showModal(cate) {
    return this.formModalService.showEntityFormModal(cate.id, this.tableId).subscribe(v => {
      /SUCCESS/i.test(v.status) && this.fieldUpdated.emit(1)
    })
  }

  isBlank(x: any) {
    return isBlank(x);
  }

  mouseEnter(item: FieldCategoryInfo) {
    if (this.allowDrop && !item.uneditable) {
      this.overItem = item;
    }
  }
  mouseLeave(item: FieldCategoryInfo) {
    this.overItem = null;
  }

  getCategories() {
    this.metaService.getTableInfo(this.tableId).subscribe(v => {
      this.tableInfo = v;
      this.categories = sortByKey(Object.keys(v.category_info).map(i => ({...v.category_info[i], id: +i})), 'sort')
      this.cdr.detectChanges();
    });
  }

  drop(event: CdkDragDrop<FieldCategoryInfo[]>) {
    moveItemInArray(this.categories, event.previousIndex, event.currentIndex);
    this.categories.forEach((item, i) => {
      item.sort = i + 1;
    });
    this.updateCategory();
    this.cdr.detectChanges();
  }

  clickItem(item: FieldCategoryInfo) {
    this.activeId = item.id;
    this.activeIdChange.emit(item.id);
    this.cdr.detectChanges();
  }

  clearValue() {
    this.activeId = null;
    this.activeIdChange.emit(null);
    this.cdr.detectChanges();
  }

  addItem() {
    const id = Math.max(...this.categories.map(i => i.id)) + 1;
    const item = {id, name: ''}
    this.categories.push(item);
    this.editItem(item);
  }

  deleteItem(item: FieldCategoryInfo) {
    this.categories = this.categories.filter(i => i !== item);
    this.cdr.detectChanges();
    this.updateCategory();
  }

  editItem(item: FieldCategoryInfo) {
    this.cancelInput();
    this.editId = item.id;
    this.originValue = item.name;
    this.cdr.detectChanges();
  }

  confirmEdit(item: FieldCategoryInfo) {
    if (item.name !== this.originValue) {
      this.updateCategory();
    }
    this.editId = null;
    this.originValue = '';
    this.cdr.detectChanges();
  }

  cancelEdit() {
    this.cancelInput();
    this.cdr.detectChanges();
  }

  private cancelInput() {
    if (isBlank(this.editId)) {
      return;
    }
    const idx = this.categories.findIndex(i => i.id === this.editId);
    if (!this.originValue) {
      this.categories.splice(idx, 1);
    } else {
      this.categories[idx].name = this.originValue;
    }
    this.editId = null;
    this.originValue = '';
  }

  updateCategory() {
    this.metaService.updateTableInfo({
      ...this.tableInfo,
      category_info: this.categories.reduce((res, item) => ({...res, [item.id]: item}), {})
    }).subscribe(v =>  this.nzMessageService.success('成功'), err => this.nzMessageService.error('修改失败'));
  }

}
