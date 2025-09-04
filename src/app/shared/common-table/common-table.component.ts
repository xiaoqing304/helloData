import {
  AfterViewInit,
  ChangeDetectionStrategy,
  ChangeDetectorRef,
  Component, ElementRef, EventEmitter,
  Input, OnChanges,
  OnInit, Output, QueryList, SimpleChanges,
  TemplateRef,
  ViewChildren
} from '@angular/core';
import * as moment from "moment";
import {isBlank} from "../utils/unit";
import {TtI18nBase} from "../i18n/tt-i18n.base";
import {I18nService} from "../../core/services/i18n.service";
import {CommonService} from "../../core/services/common.service";
import {Observable} from "rxjs";
import debounce from 'lodash/debounce'
import {FormModalService} from "../form-modal/form-modal.service";
import {InputBoolean, NzTooltipDirective} from "ng-zorro-antd";
import {ValueOf} from "../../interface/base";

export interface ColumnCfg {
  key: string;
  name?: string;
  sort?: 'string' | 'number' | 'date';
  filter?: 'select' | 'singleSelect' | 'fuzzy' | { value: string | number, text: string }[] | Observable<{ value: string | number, text: string }[]>;
  filterFn?: (value, data) => boolean;
  filterWidth?: string;
  width?: string;
  fixed?: boolean;
  ellipsis?: boolean;
  format?: (value, data) => any;
  useTableFilter?: boolean;
  visible?: boolean;
  disabledChangeVisible?: boolean;
  clearTooltipAfterClick?: boolean
}

@Component({
  selector: 'app-common-table',
  templateUrl: './common-table.component.html',
  styleUrls: ['./common-table.component.less']
})
export class CommonTableComponent<T extends Record<any, any> = any> extends TtI18nBase implements OnInit, AfterViewInit {

  columnList: any[] = [];
  page = 1;
  pageSize = 10;
  filterValues: { [k: string]: string | string[] } = {};
  filteredData: T[] = [];
  listOfCurrentPageData: T[] = [];
  originData: T[] = [];
  owner = 'My';
  allChecked = false;
  indeterminate = false;
  checkedSet = new Set<T>();
  x: string;

  @Input() set checkedItems(v: T[]) {
    this.checkedSet.clear()
    v?.forEach(i => this.checkedSet.add(i));
  };
  @Output() checkedItemsChange = new EventEmitter<T[]>()
  @Output() clickItem = new EventEmitter<T>()

  @Input() defaultVisibleKeys: string[];
  @Input() ownerKey: string | false = 'owner';
  @Input() size: 'normal' | 'large' = 'normal';
  @Input() tableKey: string; // 用于I18n及localStorage
  @Input() @InputBoolean() allowCheck: boolean;
  @Input() isDiff = false
  @Input() set data(v: T[]) {
    this.originData = v;
    this.checkedSet.clear();
    this.loading = false;
    this.updateInfo();
    this.filterData();
  };

  @Input() loading = true;
  @Input() set columnCfg(v: ColumnCfg[]) {
    this.columnList = createColumnList(v, this.data) || [];
    let col = this.defaultVisibleKeys;
    if (col?.length) {
      try {
        const localCols = JSON.parse(localStorage.getItem(this.tableKey + '_vc'));
        if (Array.isArray(localCols) && localCols.length) {
          col = localCols;
        }
      } catch (e) {
        console.error(e)
      }
    }
    if (col?.length) {
      this.columnList.forEach(i => {
        i.visible = col.includes(i.key)
      });
    }
    this.updateWidth()
  };

  @Input() @InputBoolean() bordered = false;
  @Input() tdRef: { [k: string]: TemplateRef<{ $implicit: T, value: ValueOf<T>, column: ColumnCfg, index: number }> };
  @Input() thRef: { [k: string]: TemplateRef<any> };
  @Input() extraHeadRef: TemplateRef<any>;
  @Input() extraCheckInfoRef: TemplateRef<any>;
  @Input() extraHeadBeforeRef: TemplateRef<any>;
  @Input() extraHeadAfterRef: TemplateRef<any>;
  @Input() isOwnerItem: (v: any) => boolean = (v) => this.ownerKey && v[this.ownerKey] === this.commonService.username;
  @Input() isPageNation :boolean = true
  @Input() xScroll = '1200px'
  @ViewChildren(NzTooltipDirective) toolTips: QueryList<NzTooltipDirective>

  constructor(
    private elementRef: ElementRef,
    private commonService: CommonService,
    protected i18nService: I18nService
  ) {
    super(i18nService)
  }

  ngAfterViewInit() {
  }

  get filterColumn() {
    return this.columnList.filter(i => !i.useTableFilter && i.filter)
  }

  get hColSpan() {
    return this.columnList.filter(i => i.visible).length + (this.defaultVisibleKeys ? 1 : 0);
  }


  i18nKey(columnKey: string, beforeStr?: string) {
    return `${beforeStr ? beforeStr + '.' : ''}table.column.${this.tableKey ? this.tableKey + '.' : ''}${columnKey}`
  }

  ngOnInit(): void {
  }

  reset() {
    this.page = 1;
    this.filterValues = {};
  }

  updateInfo() {
    const {pageSize = 10, owner = 'My'} = getStorage(this.tableKey || DEFAULT);
    this.pageSize = pageSize || 10;
    this.owner = owner || 'My';
    this.updateFilterInfo();
  }

  updateFilterInfo() {
    this.columnList.forEach(col => {
      if (col.filter === 'select') {
        col.listOfFilter = Array.from(new Set(this.originData?.map(i => i[col.key]))).map(e => ({value: e, text: col.format ? col.format(e, null) : e}));
      }
    });
  }

  saveInfo() {
    saveStorage({pageSize: this.pageSize, owner: this.owner}, this.tableKey || DEFAULT)
  }

  valueChange = debounce(($event, item) => {
    this.filterValues[item.key] = $event;
    this.filterData();
  }, 300)

  filterData() {
    this.filteredData = this.originData.filter(i =>
      this.filterColumn.every(col =>
        isBlank(this.filterValues[col.key]) || col.filterFn(this.filterValues[col.key], i)
      ) && (this.ownerKey && this.owner === 'My' ? this.isOwnerItem(i) : true)
    )
  }

  ownerChange() {
    this.saveInfo();
    this.filterData();
  }

  clickTd(ev, col: ColumnCfg, data: any) {
    if (col.clearTooltipAfterClick) {
      this.toolTips.toArray().forEach(i => i.hide())
    }
  }
  //点击行 显示详情
  clickTr(ev, col: ColumnCfg, data: T) {
    if(ev.target.nodeName === 'TD') {
      this.clickItem.emit(data)
    }
  }

  updateColumnVisible() {
    const cols = this.columnList.filter(i => i.visible).map(i => i.key);
    localStorage.setItem(this.tableKey + '_vc', JSON.stringify(cols));
    this.updateWidth();
  }

  onCurrentPageDataChange(listOfCurrentPageData: T[]): void {
    this.listOfCurrentPageData = listOfCurrentPageData;
    this.updateAllCheckedStatus();
  }

  onAllChecked(checked: boolean) {
    this.listOfCurrentPageData.forEach(item => this.updateItemChecked(item, checked));
    this.updateAllCheckedStatus();
  }

  onItemChecked(data: T, checked: boolean) {
    this.updateItemChecked(data, checked)
    this.updateAllCheckedStatus()
  }
  private updateWidth() {
    this.x = this.columnList.reduce((res, item) => {
      const n = parseInt(item.width)
      return res + (isNaN(n) ? 100 : n)
    }, 0);
  }

  private updateItemChecked(data: T, checked: boolean) {
    if (!checked) {
      this.checkedSet.delete(data)
    } else {
      this.checkedSet.add(data)
    }
  }

  private updateAllCheckedStatus() {
    this.allChecked = !!this.listOfCurrentPageData.length && this.listOfCurrentPageData.every(item => this.checkedSet.has(item));
    this.indeterminate = !this.allChecked && this.listOfCurrentPageData.some(item => this.checkedSet.has(item));
    this.checkedItemsChange.next(Array.from(this.checkedSet));
  }
}

const TS_K = '_TSK_';
const DEFAULT = '__D__'

function saveStorage(data, k?: string) {
  const storage = getStorage(null) || {};
  storage[k || DEFAULT] = data
  try {
    localStorage.setItem(TS_K, JSON.stringify(storage))
  } catch (e) {
    console.error(e);
  }
}

function getStorage(k: string = DEFAULT) {
  try {
    const data = JSON.parse(localStorage.getItem(TS_K) || '{}')
    return (k ? data[k] : data) || {};
  } catch (e) {
    return {}
  }
}

function createColumnList(cfgs: ColumnCfg[], data?: any[]): any[] {
  return cfgs.map(i => {
    const k = i.key
    const cfg = {
      ...i,
      name: i.name ?? i.key,
      key: i.key,
      sortDirections: ['ascend', 'descend', null],
      sortFn: null,
      filterMultiple: true,
      listOfFilter: null,
      observableList: null,
      filterFn: null,
      visible: i.visible !== false
    }
    switch (i.sort) {
      case "string":
        cfg.sortFn = (a: any, b: any) => a[k]?.localeCompare(b[k]);
        break;
      case "date":
        cfg.sortFn = (a: any, b: any) => moment(a[k]).valueOf() - moment(b[k]).valueOf();
        break;
      case "number":
        cfg.sortFn = (a: any, b: any) => typeof a[k] !== "number" ? -1 : typeof b[k] !== 'number' ? 1 : a[k] - b[k];
        break;
      default:
        cfg.sortDirections = undefined;
        cfg.sortFn = undefined;
    }

    switch (i.filter) {
      case "fuzzy":
        cfg.filterMultiple = false;
        cfg.filterFn = (value: string, item: any) => String(item[k]).includes(value)
        break
      case "select":
      case 'singleSelect':
        cfg.filterMultiple = i.filter === 'select';
        cfg.listOfFilter = Array.from(new Set(data?.map(i => i[k]))).map(e => ({value: e, text: i.format ? i.format(e, null) : e}));
        cfg.filterFn = ((values: string[], item: any) => values.includes(item[k]))
        break
      default:
        if (i.filter instanceof Observable) {
          cfg.observableList = i.filter;
          cfg.filterFn = (values: string[], item: any) => values.includes(item[k])
        } else if (Array.isArray(i.filter)) {
          cfg.listOfFilter = i.filter;
          cfg.filterFn = (values: string[], item: any) => values.includes(item[k])
        } else {
          cfg.filterMultiple = undefined;
          cfg.listOfFilter = undefined;
        }
    }
    if (i.filterFn) {
      cfg.filterFn = i.filterFn;
    }
    return cfg
  })
}
