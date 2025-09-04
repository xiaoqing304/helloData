import {
  AfterViewInit,
  ChangeDetectionStrategy, ChangeDetectorRef,
  Component,
  EventEmitter,
  Input,
  OnDestroy,
  OnInit,
  Output,
  QueryList,
  TemplateRef,
  ViewChildren
} from '@angular/core';
import {SearchOption, TTOption} from "../interface";
import {matchStringFilterSort} from "../../utils/form";
import {CdkVirtualScrollViewport} from "@angular/cdk/scrolling";
import {InputBoolean} from "ng-zorro-antd";
import {matchSort} from "../../utils/matchSort";

@Component({
  changeDetection: ChangeDetectionStrategy.OnPush,
  selector: 'tt-option-list',
  templateUrl: './tt-option-list.component.html',
  styleUrls: ['./tt-option-list.component.less']
})
export class TtOptionListComponent<T> implements OnInit, OnDestroy, AfterViewInit {

  private lists: TTOption[] = [];
  private maxMatchKeyLength = 0;
  private enterTimer: any;
  private leaveTimer: any;

  hoverItem: TTOption;
  searchStr = ''
  activeList: TTOption[] = [];
  searchList: SearchOption[] = [];
  filteredList: SearchOption[] = [];

  focusItem: { level: number, data: TTOption }
  focusSearchItem: SearchOption;

  @Input() @InputBoolean() disabled: boolean;
  @Input() @InputBoolean() multiple: boolean;
  @Input() @InputBoolean() allowRepeat: boolean;
  @Input() @InputBoolean() showHoverExtends: boolean;
  @Input() @InputBoolean() showSelectedHoverExtends: boolean;
  @Input() @InputBoolean() disableHideOnlyOneCate: boolean;
  @Input() maxCount: number = Infinity;
  @Input() virtualItemSize = 32;
  @Input() hoverDelay = 800;
  @Input() inputWidth: string;
  @Input() hoverExtendRef: TemplateRef<{ $implicit: TTOption }>;
  @Input() cascaderOptionTemplate: TemplateRef<any>
  @Input() searchOptionTemplate: TemplateRef<any>
  @Input() columnStyles: { [k: string]: any }[] = [];
  @Input() hoverExtendWrapStyles: { [k: string]: any } = {};
  @Input() hoverExtendWrapClass: string | string[] | Set<string> | {
    [klass: string]: any;
  };
  @Input() searchColumnStyles: { [k: string]: any };
  @Input() values: T[] | T[][] = [];
  @Input() compareWith: (a: any, b: any) => boolean = (a, b) => a === b;
  @Input() openFirst: boolean = true;
  @Input() showArrow: boolean = true;
  @Input() ellipsis: boolean = true;
  @Input() trigger: 'click' | 'hover' = 'hover';
  @Input() allowChecked: (option: TTOption, level: number) => boolean = () => true;
  @Input() searchFilterString: (options: TTOption[]) => string = (opts) => opts.map(i => i.label).join(' ');
  @Input() matchProperties: string[];

  @Input() set searchText(value: string) {
    this.searchStr = value;
    this.filterList(value);
  };

  @Input() set options(v: TTOption[]) {
    this.lists = v;
    Promise.resolve().then(() => {
      this.updateList();
    })
  }

  get options() {
    return this.lists
  }

  get isHideOnlyOneCate() {
    return !this.disableHideOnlyOneCate && this.activeList[0]?.children?.length === 1 &&
      this.activeList[1] === this.activeList[0].children[0]
  }

  @Output() valueChange = new EventEmitter();
  @Output() itemHoverChange = new EventEmitter<TTOption | null>();
  @ViewChildren(CdkVirtualScrollViewport) scrollViews: QueryList<CdkVirtualScrollViewport>;

  constructor(
    private cdr: ChangeDetectorRef
  ) {
  }

  ngOnInit(): void {
    window.addEventListener('keydown', this.keyboardEvent);
  }

  ngOnDestroy() {
    window.removeEventListener('keydown', this.keyboardEvent)
  }

  ngAfterViewInit() {
    setTimeout(() => {
      if (this.values && this.values.length) {
        const values = (this.multiple ? this.values[0] : this.values) as T[];
        const idxs = values.map((i, index) =>
          this.activeList[index]?.children.filter(x => !x.hide)?.findIndex(ii => this.compareWith(ii.value, i))
        ).filter(i => i>= 0);
        this.scrollViews.toArray().forEach((view, i) => {
          view.scrollToIndex(idxs[i])
        })
      }
    })
  }

  itemWidth(colIdx: number) {
    if (!this.ellipsis) {
      return null
    }
    if (this.isHideOnlyOneCate && this.columnStyles.length) {
      const v = this.columnStyles.map((item) => item.width).filter(i => i).join(' + ');
      return `calc(${v})`;
    } else {
      return this.columnStyles[colIdx]?.width
    }
  }

  keyboardEvent = (ev) => {
    if (this.searchStr) {
      this.searchListKeyEvent(ev)
    } else {
      this.cascadeListKeyEvent(ev)
    }
    this.cdr.detectChanges();
  }

  cascadeListKeyEvent(ev) {
    switch (ev.key) {
      case "Down":
      case "ArrowDown":
        ev.preventDefault();
        this.focusMoveVer(1);
        break;
      case "Up": // IE/Edge specific value
      case "ArrowUp":
        ev.preventDefault();
        this.focusMoveVer(-1);
        break;
      case "Left": // IE/Edge specific value
      case "ArrowLeft":
        ev.preventDefault();
        this.focusMoveHor(-1);
        break;
      case "Right": // IE/Edge specific value
      case "ArrowRight":
        ev.preventDefault();
        // Do something for "right arrow" key press.
        this.focusMoveHor(1);
        break;
      case "Enter":
        ev.preventDefault();
        if (!this.focusItem) {
          // todo?
        } else {
          this.clickItem(this.focusItem.data, this.focusItem.level);
        }
        // Do something for "enter" or "return" key press.
        break;
      case "Esc": // IE/Edge specific value
      case "Escape":
        ev.preventDefault();
        // Do something for "esc" key press.
        break;
      default:
    }
  }

  searchListKeyEvent(ev) {
    switch (ev.key) {
      case "Down":
      case "ArrowDown":
        ev.preventDefault();
        this.searchFocusMove(1);
        break;
      case "Up": // IE/Edge specific value
      case "ArrowUp":
        ev.preventDefault();
        this.searchFocusMove(-1);
        break;
      case "Enter":
        ev.preventDefault();
        this.clickSearchItem(this.focusSearchItem);
        break;
      case "Esc": // IE/Edge specific value
      case "Escape":
        // Do something for "esc" key press.
        break;
      default:
        return; // Quit when this doesn't handle the key event.
    }
  }

  focusMoveVer(index: number) {
    let focusIndex;
    if (this.focusItem) {
      const dataList = this.activeList[this.focusItem.level].children;
      const idx = dataList.indexOf(this.focusItem.data) + index;
      focusIndex = (dataList.length + idx) % dataList.length
      this.focusItem.data = dataList[focusIndex];
    } else {
      const values = (this.multiple ? this.values[0] : this.values) as T[];
      let level = values?.length ? values.length - 1 : this.activeList.length - 1;
      const dataList = this.activeList[level].children;
      const levelIndex = values?.length ?
        dataList.findIndex(i => this.compareWith(values[level], i.value)) : -1;
      focusIndex = levelIndex > 0 ? levelIndex : index > 0 ? 0 : dataList.length - 1;
      this.focusItem = {
        level,
        data: dataList[focusIndex]
      }
    }
    if (this.focusItem.data?.children?.length) {
      this.activeList[this.focusItem.level + 1] = this.focusItem.data
    }

    this.changeScroll(index, focusIndex, (i) => {
      this.focusItem.data = this.activeList[this.focusItem.level].children[i];
    })
  }

  focusMoveHor(index: number) {
    if (this.focusItem) {
      const level = this.focusItem.level + index;
      if (level < 0) {
        return;
      }
      if (level >= this.activeList.length) {
        if (!this.focusItem.data.children || !this.focusItem.data.children.length) {
          return;
        }
        this.activeList.push(this.focusItem.data);
        this.focusItem.level = level;
        this.focusItem.data = this.focusItem.data.children[0];
        return;
      }
      if (this.focusItem.level > level) {
        this.focusItem.data = this.activeList[level + 1];
        this.focusItem.level = level;
      } else {
        if (!this.focusItem.data.children || !this.focusItem.data.children.length) {
          return;
        }
        this.activeList[level] = this.focusItem.data;
        this.focusItem.data = this.activeList[level].children[0];
        this.focusItem.level = level;
      }
    } else {
      const level = index > 0 ? 0 : this.activeList.length - 1;
      this.focusItem = {
        level,
        data: this.activeList[level].children[0]
      }
    }
    this.levelChange(index);
  }

  searchFocusMove(index: number) {
    let focusIndex;
    if (this.focusSearchItem) {
      const idx = this.filteredList.indexOf(this.focusSearchItem) + index;
      focusIndex = (this.filteredList.length + idx) % this.filteredList.length;
    } else {
      focusIndex = index > 0 ? 0 : this.filteredList.length - 1;
    }
    this.focusSearchItem = this.filteredList[focusIndex];
    this.changeScroll(index, focusIndex, (i) => {
      this.focusSearchItem = this.filteredList[i];
    })
  }

  updateList() {
    const root = {label: '$$$ROOT', value: '$$$ROOT', children: this.lists}
    this.activeList = [root];
    let actives: TTOption[] = [];
    if (this.values && this.values.length) {
      actives = this.getActiveOption(this.lists, (this.multiple ? this.values[0] : this.values) as T[])
    } else if (this.openFirst) {
      let cur = this.lists[0];
      while (cur) {
        if (cur.children?.length || cur.showChildrenEmpty) {
          actives.push(cur);
        }
        cur = cur.children?.[0];
      }
    } else if (this.lists.length === 1) {
      actives = [this.lists[0]];
    }
    this.activeList.push(...actives);
    this.searchList = this.createSearchOption(this.lists)
    if (this.showHoverExtends && this.showSelectedHoverExtends) {
      const values = this.multiple ? (this.values as T[][]).flatMap(v => v) : this.values as T[];
      this.hoverItem = this.activeList[this.activeList.length - 1]?.children?.find(o => this.compareWith(o.value, values[values.length - 1]))
    }
    this.cdr.detectChanges();
  }

  filterList(value: string) {
    if (this.matchProperties?.length) {
      this.filteredList = matchSort(this.searchList, value,
        [...Array(this.maxMatchKeyLength)].map((_, i) => 'sortInfo.' + i));
    } else {
      this.filteredList = matchStringFilterSort(this.searchList, value, (item) => item.label)
    }
  }

  getActiveOption(options: TTOption[], values: any[]) {
    const v = [...values];
    const cur = v.shift();
    if (!cur) return [];
    const data = options.find(i => this.compareWith(i.value, cur))
    if (data && data.children && data.children.length) {
      return [data].concat(this.getActiveOption(data.children, v))
    } else {
      return []
    }
  }

  clickItem(option: TTOption, colIdx: number, ev?) {
    if (option.disabled) {
      return;
    }
    this.active(option, colIdx);
    if (this.allowChecked(option, colIdx)) {
      let i = colIdx;
      const values = [option];
      while (i > 0) {
        values.unshift(this.activeList[i]);
        i--;
      }
      this.valueChecked(values)
    }
  }

  enterItem(option: TTOption, colIdx: number, ev?) {
    if (this.trigger !== 'hover') {
      return;
    }
    if (option.disabled) {
      return;
    }
    this.active(option, colIdx);
    this.hoverEnterItem(option);
  }

  hoverEnterItem(option: TTOption | SearchOption) {
    if (!this.showHoverExtends) return
    clearTimeout(this.enterTimer);
    clearTimeout(this.leaveTimer);
    let myOption: TTOption = (option as SearchOption).values ? (option as SearchOption).values[1] : (option as TTOption)
    this.enterTimer = setTimeout(() => {
      if (this.hoverItem !== myOption) {
        this.hoverItem = myOption
        this.itemHoverChange.emit(myOption);
        this.cdr.detectChanges()
      }
    }, typeof this.hoverDelay === 'number' ? this.hoverDelay : 800)
  }

  mouseLeave() {
    if (!this.showHoverExtends) return
    clearTimeout(this.enterTimer);
    clearTimeout(this.leaveTimer);
    this.leaveTimer = setTimeout(() => {
      this.hoverItem = null
      this.itemHoverChange.emit(null)
      this.cdr.detectChanges()
    }, 100)
  }

  clickSearchItem(option: SearchOption) {
    if (option.disabled) {
      return;
    }
    this.valueChecked(option.values);
  }

  active(option: TTOption, colIdx: number) {
    this.activeList.splice(colIdx + 1, this.activeList.length)
    if ((!option.children || !option.children.length) && !option.showChildrenEmpty) {
      return;
    }
    if (this.openFirst) {
      const actives = []
      let cur = option;
      while (cur) {
        if (cur.children?.[0] || cur.showChildrenEmpty) {
          actives.push(cur);
        }
        cur = cur.children?.[0];
      }
      this.activeList.push(...actives)
    } else {
      this.activeList.push(option)
    }
  }

  valueChecked(values: TTOption[]) {
    if (this.multiple) {
      const valueList = this.values as T[][];
      const idx = this.findCheckedGroupIndex(values);
      // todo 暂不支持多选时 选择非叶子节点
      if (!this.allowRepeat && idx >= 0) {
        valueList.splice(idx, 1)
        this.values = valueList;
        this.valueChange.emit(this.findOptions(valueList));
      } else if (valueList.length < this.maxCount) {
        const value = values.map(i => i.value) as T[];
        valueList.push(value);
        this.values = valueList;
        this.valueChange.emit(this.findOptions(valueList));
      } else if (this.maxCount === 1 && valueList.length) {
        this.values = [values.map(i => i.value)];
        this.valueChange.emit([values])
      }
    } else {
      this.values = values.map(i => i.value);
      this.valueChange.emit(values);
    }
  }

  findOptions(valueGroup: T[][]): T[][] {
    return valueGroup.map(i => {
      const valueGroupItem = [...i];
      const res = [];
      let options = this.options;
      let cur = valueGroupItem.shift();
      while (cur) {
        const data = options.find(opt => this.compareWith(opt.value, cur));
        if (data) {
          res.push(data);
          cur = valueGroupItem.shift();
          options = data.children || [];
        } else {
          break;
        }
      }
      return res;
    })
  }

  findCheckedGroupIndex(valueOpt: TTOption[]) {
    return (this.values as T[][]).findIndex(valueItem =>
      valueItem.every((item, idx) => this.compareWith(item, valueOpt[idx].value)))
  }

  createSearchOption(options: TTOption[], level = 0, parents: TTOption[] = []) {
    return options.reduce<SearchOption[]>((res, item) => {
      const values = [...parents, item];
      if (this.allowChecked(item, level)) {
        res.push({
          label: this.searchFilterString(values),
          hide: values.some(i => i.hide),
          sortInfo: this.createSortInfo(values),
          values,
        })
      }
      if (item.children && item.children.length) {
        res.push(...this.createSearchOption(item.children, level++, values))
      }
      return res
    }, [])
  }

  createSortInfo(values: TTOption[]) {
    if (this.matchProperties?.length) {
      const totalMatch = values.map(opt => this.matchProperties.map(k => opt.value[k]))
      const sortValues = this.matchProperties.map((_, i) => {
        return totalMatch.map(item => item[i])
      }).flatMap(v => v);
      if (this.maxMatchKeyLength < sortValues.length) {
        this.maxMatchKeyLength = sortValues.length
      }
      return sortValues;
    } else {
      return null
    }
  }

  isSelected(option: TTOption) {
    const values = this.multiple ? (this.values as T[][]).flatMap(v => v) : this.values as T[];
    return values.some(i => this.compareWith(i, option.value))
  }

  equalSearchOption(option: SearchOption) {
    if (this.multiple) {
      return (this.values as T[][]).some(valueItem =>
        option.values.every((item, i) => this.compareWith(item.value, valueItem[i])))
    }
    return option.values.every((item, i) => this.compareWith(item.value, this.values[i]))
  }

  levelChange(direct: number) {
    const view = this.getCurrentScrollView();
    const viewSize = this.getScrollViewSize();
    const topBound = this.getScrollViewOffsetIndex();
    const idx = this.activeList[this.focusItem.level].children.indexOf(this.focusItem.data)
    if (direct < 0 && (idx < topBound || idx > topBound + viewSize)) {
      view.scrollToIndex(idx);
    } else if (direct > 0 && (idx < topBound || idx > topBound + viewSize)) {
      this.focusItem.data = this.activeList[this.focusItem.level].children[topBound];
    }
  }

  changeScroll(direct: number, focusIndex: number, changeFocus: (focusIndex) => void) {
    const view = this.getCurrentScrollView();
    const viewSize = this.getScrollViewSize();
    const topBound = this.getScrollViewOffsetIndex();
    const totalSize = view.getDataLength();
    if (focusIndex === 0 || focusIndex === totalSize - 1) {
      view.scrollToIndex(focusIndex);
      return;
    }
    if (focusIndex < topBound - 1 || focusIndex > topBound + viewSize) {
      const changeIndex = direct > 0 ? topBound : topBound + viewSize - 1;
      changeFocus(changeIndex);
      return;
    }
    if (direct > 0 && focusIndex === topBound + viewSize) {
      view.scrollToIndex(topBound + 1);
    } else if (direct < 0 && focusIndex === topBound - 1) {
      view.scrollToIndex(topBound - 1);
    }
  }

  getCurrentScrollView() {
    return this.scrollViews.toArray()[this.searchStr ? 0 : this.focusItem.level];
  }

  getScrollViewOffsetIndex() {
    const view = this.getCurrentScrollView()
    return Math.ceil(view.measureScrollOffset('top') / this.virtualItemSize)
  }

  getScrollViewSize() {
    const view = this.getCurrentScrollView()
    return Math.floor(view.getViewportSize() / this.virtualItemSize);
  }

  compareSearch(a: SearchOption, b: SearchOption): boolean {
    return a && b && a.values?.length === b.values?.length && a.values.every(
      (o, i) => this.compareWith(o.value, b.values[i].value)
    )
  }
}
