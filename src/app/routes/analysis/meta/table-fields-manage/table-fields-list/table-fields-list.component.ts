import {Component, Input, OnChanges, OnInit, SimpleChanges} from '@angular/core';
import {CdkDragDrop, moveItemInArray} from "@angular/cdk/drag-drop";
import {CategoryId, MetricType, TableField} from "../../../../../interface/base";
import {CommonService} from "../../../../../core/services/common.service";
import {isBlank} from "../../../../../shared/utils/unit";
import {FieldCategoryInfo} from "../../../../../interface/database";
import {TtI18nBase} from "../../../../../shared/i18n/tt-i18n.base";
import {I18nService} from "../../../../../core/services/i18n.service";
import {NzNotificationService} from "ng-zorro-antd";
import {FormModalService} from "../../../../../shared/form-modal/form-modal.service";
import {sortByKey} from "../../../../../shared/utils/matchSort";
import {MetaService} from "../../../../../core/services/meta.service";
import {getDimensionType, isRealColumn} from "../../../../../shared/utils/dictionary";
import {Observable, of} from "rxjs";
import {MetricService} from "../../../../../core/services/metric.service";
import {FunnelService} from "../../../../../core/services/funnel.service";
import {FilterService} from "../../../../../core/services/filter.service";
import {CohortService} from "../../../../../core/services/cohort.service";
import {map} from "rxjs/operators";
import {dateMoment} from "../../../../../shared/tt-chart/chart/utils";

interface Field {
  checked: boolean;
  field: TableField;
  entityInfo?: any;
  sort?: number;
}

@Component({
  selector: 'app-table-fields-list',
  templateUrl: './table-fields-list.component.html',
  styleUrls: ['./table-fields-list.component.less']
})
export class TableFieldsListComponent extends TtI18nBase implements OnInit, OnChanges {

  @Input() overCategory: FieldCategoryInfo;
  @Input() tableId: number;
  @Input() tableName: string;
  @Input() categoryId: number;
  loading: boolean = false;
  isMulti: boolean = false;
  inDrag: TableField;
  checkedAll = false;
  indeterminate = false;
  isOwner = false;
  allFields: Field[] = [];
  fields: Field[] = [];
  filterFields: Field[] = [];
  topList: Field[] = [];
  others: Field[] = [];
  categoriesMap: { [k: string]: FieldCategoryInfo } = {};
  filterParam = {
    type: [],
    keyword: ''
  }
  isBlank = isBlank;

  constructor(
    private notification: NzNotificationService,
    private formModalService: FormModalService,
    private commonService: CommonService,
    private metricService: MetricService,
    private funnelService: FunnelService,
    private filterService: FilterService,
    private cohortService: CohortService,
    private metaService: MetaService,
    protected i18nService: I18nService
  ) {
    super(i18nService);
  }

  get username() {
    return this.commonService.username;
  }

  get isSuperman() {
    return this.commonService.isSuperman();
  }

  get disableSort() {
    return isBlank(this.categoryId) || this.filterParam.type?.length || this.filterParam.keyword || this.isMulti;
  }

  get checkedCount() {
    return this.isMulti ? this.fields.filter(i => i.checked && isRealColumn(i.field.field_type)).length : 0
  }

  get isEntityCate() {
    // const cate = this.categoriesMap[this.categoryId]?.name
    return this.formModalService.isEntity(this.categoryId?.toString());
  }

  ngOnInit(): void {
  }

  ngOnChanges(changes: SimpleChanges) {
    if (changes.hasOwnProperty('tableId')) {
      this.getTableFields()
    }
    if (changes.hasOwnProperty('categoryId') && !changes.hasOwnProperty('tableId')) {
      this.updateRenderList();
    }
  }

  getTableFields() {
    this.loading = true;
    this.commonService.getDimensionCache({table_id: String(this.tableId)}).subscribe(v => {
      this.allFields = v.map(i => ({field: i, checked: false, sort: i.category_order}));
      this.updateRenderList();
      this.loading = false;
    })
    this.metaService.getTableInfo(this.tableId).subscribe(v => {
      this.categoriesMap = v.category_info;
    });
  }

  updateRenderList() {
    const cate = this.categoriesMap[this.categoryId]?.name
    if (this.formModalService.isEntity(this.categoryId?.toString()) && this.categoryId.toString() !== '2' && this.categoryId.toString()!== '4' && cate !== '计算指标' && cate !== '复合指标') {
      this.loading = true;
      this.getList(this.categoryId.toString()).subscribe(v => {
        this.fields = v;
        this.loading = false;
        this.filterList();
      })
    } else {
      this.fields = isBlank(this.categoryId) ? this.allFields : this.allFields.filter(i => i.field.category_type == this.categoryId)
      this.filterList();
    }
  }

  filterList() {
    const {type, keyword} = this.filterParam;
    const isEntity = this.isEntityCate;
    const filterFields = this.fields.filter(i =>
      (!type?.length || type.some(t => i.field[t])) &&
      (!keyword || (i.field.alias.includes(keyword) || i.field.source_name?.includes(keyword))) &&
      (!isEntity || !this.isOwner || i.field.isOwner)
    );
    this.filterFields = sortByKey(filterFields, 'sort');
    if (isBlank(this.categoryId)) {
      this.topList = [];
      this.others = [...this.filterFields];
    } else {
      this.topList = this.filterFields.filter(i => i.sort);
      this.others = this.filterFields.filter(i => !i.sort);
    }
    this.updateCheckAll();
  }

  toggleCheckMulti() {
    if (this.isMulti) {
      this.fields.forEach(i => i.checked = false);
      this.checkedAll = false;
      this.indeterminate = false;
    }
    this.isMulti = !this.isMulti;
  }

  checkItem(item: Field) {
    if (!isRealColumn(item.field.field_type)) {
      return;
    }
    item.checked = !item.checked;
    this.updateCheckAll();
  }

  toggleCHeckAll() {
    this.checkedAll = !this.checkedAll;
    this.indeterminate = false;
    this.filterFields.forEach(item => item.checked = this.checkedAll);
  }

  checkReverse() {
    this.filterFields.forEach(item => item.checked = !item.checked);
    this.updateCheckAll();
  }

  private updateCheckAll() {
    const checkedLength = this.filterFields.filter(i => i.checked).length;
    this.indeterminate = checkedLength > 0 && checkedLength < this.filterFields.length;
    this.checkedAll = checkedLength === this.filterFields.length;
  }

  dragReleased(item: TableField) {
    console.log('dragReleased', item, this.overCategory);
    if (this.overCategory) {
      let fields: number[];
      if (this.isMulti) {
        fields = this.fields.filter(i => i.checked && isRealColumn(i.field.field_type)).map(i => {
          i.checked = false;
          i.field.category_type = this.overCategory.id
          return i.field.id
        });
        this.updateCheckAll();
      } else {
        item.category_type = this.overCategory.id
        fields = [item.id]
      }
      this.updateRenderList();
      this.metaService.changeFieldsCategory(fields, this.overCategory.id, this.tableId).subscribe(v => {
        this.notification.success('操作成功', '')
      }, error => {
        this.notification.error('操作失败', '')
      });
    }
  }

  editField(item?: TableField, isCopy?: boolean) {
    const type = getDimensionType(item?.field_type);
    switch (type) {
      case "cohort":
        this.formModalService.showCohortModal(item, isCopy).subscribe();
        break
      case "compound":
        this.formModalService.showMetricModal(isCopy ? 'Copy' : 'Edit', {id: item.id, isCompound: true}).subscribe();
        break;
      case "funnel":
        this.formModalService.showFunnelModal(isCopy ? 'Copy' : 'Edit', item.id).subscribe();
        break
      case "measure":
      case "metric":
        this.formModalService.showMetricModal(isCopy ? 'Copy' : 'Edit', item.id).subscribe();
        break;
      case "predefine_filter":
        this.formModalService.showFilterModal(item, isCopy).subscribe();
        break;
      default:
        this.formModalService.showTableFieldModal(this.tableId, item).subscribe();
    }
  }

  allowDelete(item) {
    const type = getDimensionType(item?.field_type);
    return item?.field_type === 'derived_column' || item?.field_type === 'original_column' || item?.field_type === 'lookup_column' ||
      ['compound', 'funnel', 'measure', 'metric', 'cohort', 'predefine_filter'].includes(type);
  }

  isEntity(item) {
    return ['compound', 'funnel', 'measure', 'metric', 'cohort', 'predefine_filter'].includes(getDimensionType(item?.field_type));
  }

  getList(cateName: string): Observable<Field[]> {
    switch (cateName) {
      case CategoryId.预定义指标:
        return this.metricService.listMetrics({fetch_all: 1})
          .pipe(map((v: any[]) =>
            v.filter(i => i.type !== MetricType.PerActor && i.table === this.tableName)
              .map(i => ({
                checked: false,
                entityInfo: i,
                field: this.createField(i, 'custom_metric')
              } as Field))
          ));
      case CategoryId.个体指标:
        return this.metricService.listMetrics({fetch_all: 1})
          .pipe(map((v: any[]) =>
            v.filter(i => i.type === MetricType.PerActor && i.table === this.tableName)
              .map(i => ({
                checked: false,
                entityInfo: i,
                field: this.createField(i, 'per_actor_metric')
              } as Field))
          ));
      case CategoryId.计算指标Or复合指标:
        return this.metricService.getCompositeMetricList()
          .pipe(map((v: any[]) =>
            v.filter(i => i.table1 === this.tableName || i.table2 === this.tableName)
              .map(i => ({
                checked: false,
                entityInfo: i,
                field: this.createField(i, 'composite_metric')
              } as Field))
          ));
      case CategoryId.漏斗指标:
        return this.funnelService.listFunnels({fetch_all: 1})
          .pipe(map((v: any[]) =>
            v.filter(i => i.table === this.tableName)
              .map(i => ({
                checked: false,
                entityInfo: i,
                field: this.createField(i, 'current_state')
              } as Field))
          ));
      case CategoryId.常用筛选:
        return this.filterService.getFilterList()
          .pipe(map((v: any[]) =>
            v.filter(i => i.table_id === +this.tableId)
              .map(i => ({
                checked: false,
                entityInfo: i,
                field: this.createField(i, 'predefine_filter')
              } as Field))
          ));
      default:
        return of([])
    }
  }

  deleteField(item: TableField) {
    const type = getDimensionType(item?.field_type);
    let ob: Observable<any>;
    switch (type) {
      case "compound":
        ob = this.metricService.delCompositeMetric(item.id)
        break;
      case "funnel":
        ob = this.funnelService.deleteFunnel({funnel_id: item.id})
        break;
      case "measure":
      case "metric":
        ob = this.metricService.deleteMetric({metric_id: item.id})
        break;
      case "cohort":
        ob = this.cohortService.deleteCohort({cohort_id: item.id})
        break;
      case "predefine_filter":
        ob = this.filterService.deleteFilter(item.id)
        break;
      default:
        if (item?.field_type === 'derived_column' || item?.field_type === 'original_column' || item?.field_type === 'lookup_column') {
          ob = this.commonService.deleteDerivedColumn(item.id)
        }
    }

    ob?.subscribe(e => {
      if (!e) return
      this.notification.success('删除成功', '')
      this.getTableFields()
    }, error => {
      this.notification.error('删除失败', '')
    })
  }

  drop({currentIndex, previousIndex}: CdkDragDrop<TableField[]>) {
    if (previousIndex !== currentIndex) {
      const sort = this.topList[currentIndex].sort;
      moveItemInArray(this.topList, previousIndex, currentIndex);
      const item = this.topList[currentIndex];
      item.sort = sort;
      item.field.category_order = sort;
      this.commonService.updateColumn(item.field).subscribe(v => {
        this.notification.success('操作成功', '')
      }, error => {
        this.notification.error('操作失败', '')
      })
    }
  }

  setTop(item: Field) {
    const sort = Math.max(...this.topList.map(i => i.sort), 0) + 1;
    item.sort = sort;
    item.field.category_order = sort;
    this.others = this.others.filter(i => i !== item);
    this.topList.push(item);
    this.commonService.updateColumn(item.field).subscribe(v => {
      this.notification.success('操作成功', '');
    }, error => {
      this.notification.error('操作失败', '')
    })
  }

  cancelTop(item: Field) {
    item.sort = null;
    item.field.category_order = null;
    this.topList = this.topList.filter(i => i !== item);
    this.loading = true;
    this.commonService.updateColumn(item.field).subscribe(v => {
      this.notification.success('操作成功', '')
      this.getTableFields();
    }, error => {
      this.notification.error('操作失败', '')
      this.loading = false;
    })
  }

  isRealColumn(type: string) {
    return isRealColumn(type);
  }

  createField(i: any, field_type: string) {
    return {
      name: i.name,
      id: i.id,
      type: 'column',
      field_type,
      alias: i.name || '未命名',
      official: i.official,
      description: `[${i.creator}${dateMoment(i.update_time).format('YYYY-MM-DD HH:mm')}]${i.description || ''}`,
      isOwner: i.creator === this.username
    } as TableField;
  }
}
