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
  TemplateRef, ViewChild,
  ViewChildren
} from '@angular/core';
import {TtSelectOption} from "../interface";
import {matchStringFilterSort} from "../../utils/form";
import {CdkVirtualScrollViewport} from "@angular/cdk/scrolling";
import {matchSort} from "../../utils/matchSort";
import {InputBoolean} from "ng-zorro-antd";
import { DeviceService } from 'src/app/core/services/device.service';

@Component({
  changeDetection: ChangeDetectionStrategy.OnPush,
  selector: 'tt-select-option-list',
  templateUrl: './tt-option-list.component.html',
  styleUrls: ['./tt-option-list.component.less']
})
export class TtSelectOptionListComponent implements OnInit, OnDestroy, AfterViewInit {

  private lists: TtSelectOption[] = [];

  searchStr = ''
  filteredList: TtSelectOption[] = [];
  focusSearchItem: TtSelectOption;

  @Input() @InputBoolean() disabledCustomInput: boolean;
  @Input() maxCount = Infinity;
  @Input() virtualItemSize = 32;
  @Input() inputWidth: string;
  @Input() optionTemplate: TemplateRef<any>
  @Input() optionInputTemplate: TemplateRef<any>
  @Input() columnStyles: {[k: string]: any};
  @Input() values: any[] = [];
  @Input() compareWith: (a: any, b: any) => boolean = (a, b) => a === b;
  @Input() openFirst: boolean = true;
  @Input() showArrow: boolean = true;
  @Input() ellipsis: boolean = true;
  @Input() trigger: 'click' | 'hover' = 'hover';
  @Input() allowChecked: (option: TtSelectOption, level: number) => boolean = () => true;
  @Input() searchFilterString: (options: TtSelectOption) => string = (opt) => opt.label;
  @Input() matchProperties: string[] = [];
  @Input() set searchText(value: string) {
    this.searchStr = value;
    this.filterList(value);
  };
  @Input() set options(v: TtSelectOption[]) {
    this.lists = v;
    this.filteredList = [...v, ...this.createNewOption()];
  }
  get isMobile () {
    return this.deviceService.isMobile
  }

  get options() {
    return this.lists
  }

  @Output() valueChange = new EventEmitter();
  @ViewChild(CdkVirtualScrollViewport) scrollView: CdkVirtualScrollViewport;

  constructor(
    private cdr: ChangeDetectorRef,
    private deviceService:DeviceService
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
        const idxs = this.filteredList.findIndex(i => this.values.find(ii => this.compareWith(i.value, ii)))
        this.scrollView.scrollToIndex(idxs);
      }
    })
  }

  keyboardEvent = (ev) => {
    this.searchListKeyEvent(ev)
    this.cdr.detectChanges();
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
        if (this.focusSearchItem) {
          this.clickSearchItem(this.focusSearchItem);
        } else if (!this.disabledCustomInput && this.searchStr) {
          this.splitNewValue();
          this.emitChange()
        }
        break;
      case "Backspace":
        if (!this.searchStr && this.values?.length) {
          this.values.pop();
          this.emitChange();
        }
        break
      case "Esc": // IE/Edge specific value
      case "Escape":
        // Do something for "esc" key press.
        break;
      default:
        return; // Quit when this doesn't handle the key event.
    }
  }

  searchFocusMove(index: number) {
    let focusIndex;
    if (this.focusSearchItem) {
      const idx = this.filteredList.indexOf(this.focusSearchItem) + index;
      focusIndex = (this.filteredList.length + idx) % this.filteredList.length;
    } else {
      focusIndex = index > 0 ? -Infinity : Infinity;
    }
    this.focusSearchItem = this.filteredList[focusIndex];
    this.changeScroll(index, focusIndex, (i) => {
      this.focusSearchItem = this.filteredList[i];
    })
  }

  filterList(value: string) {
    let list;
    if (this.matchProperties?.length) {
      list = matchSort([...this.lists, ...this.createNewOption()], value, this.matchProperties)
    } else {
      list = matchStringFilterSort([...this.lists, ...this.createNewOption()], value, (item) => this.searchFilterString(item));
    }
    const ext = []
    if (!this.disabledCustomInput && value?.trim() && !list.find(i => this.compareWith(i.value, value.trim()))) {
      ext.push({label: value.trim(), value: value.trim(), isInput: true})
    }
    this.filteredList = [...ext, ...list];
    this.focusSearchItem = null;
    this.cdr.detectChanges();
    this.scrollView?.scrollToIndex(0);
  }

  clickSearchItem(option: TtSelectOption) {
    if (!option || option.disabled) {
      return;
    }
    if (this.isChecked(option)) {
      const idx = this.values.findIndex(i => this.compareWith(option.value, i))
      this.values.splice(idx, 1)
      this.emitChange();
    } else {
      if (this.maxCount === 1) {
        this.values = [option.value];
        this.emitChange();
      } else if (this.values.length < this.maxCount) {
        this.values.push(option.value);
        this.emitChange();
      }
    }
  }

  emitChange() {
    this.valueChange.emit(this.values.map(i =>
      [...this.lists, ...this.createNewOption()].find(ii => this.compareWith(ii.value, i))).filter(i => i)
    )
  }

  changeScroll(direct: number, focusIndex: number, changeFocus: (focusIndex) => void) {
    const view = this.getCurrentScrollView();
    if (!view) return;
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
    return this.scrollView;
  }

  getScrollViewOffsetIndex() {
    const view = this.getCurrentScrollView()
    return Math.ceil(view.measureScrollOffset('top') / this.virtualItemSize)
  }

  getScrollViewSize() {
    const view = this.getCurrentScrollView()
    return Math.floor(view.getViewportSize() / this.virtualItemSize);
  }

  compareSearch(a: TtSelectOption, b: TtSelectOption): boolean {
    return a && b && this.compareWith(a.value, b.value)
  }

  isChecked(option: TtSelectOption) {
    return this.values.some(i => this.compareWith(option.value, i))
  }

  splitNewValue() {
    const newValues =  this.searchStr?.split(',')
      .filter(i => i.trim()).map(i => i.trim());
    let values = Array.from(new Set([...this.values, ...newValues]));
    if (this.maxCount === 1 && newValues.length) {
      values = [newValues[0]]
    } else {
      values = values.slice(0, this.maxCount) || [];
    }
    this.values = values;
  }

  createNewOption(): TtSelectOption[] {
    return this.values
      .filter(i => !this.lists.find(ii => this.compareWith(ii.value, i)))
      .map(i => ({
        label: i,
        value: i
      }))
  }
}
