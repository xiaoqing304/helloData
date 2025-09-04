import {Component, EventEmitter, Input, OnInit, Output} from '@angular/core';
import {InputBoolean} from "ng-zorro-antd";
import {CommonService} from "../../../core/services/common.service";
import {DashboardTransferItem} from "../interface";
import debounce from 'lodash/debounce';

@Component({
  selector: 'app-dashboard-transfer-list',
  templateUrl: './dashboard-transfer-list.component.html',
  styleUrls: ['./dashboard-transfer-list.component.less']
})
export class DashboardTransferListComponent implements OnInit {

  list: DashboardTransferItem[] = [];
  my: DashboardTransferItem[] = [];
  others: DashboardTransferItem[] = [];
  all: DashboardTransferItem[] = [];
  isMy: boolean = true;
  text: string;
  @Input() mode: 'default' | 'clear' = 'default';
  @Input() disabled: boolean;
  @Input() @InputBoolean() showGroup;
  @Input() set items(v: DashboardTransferItem[]) {
    if (this.list !== v) {
      this.list = v || [];
      this.updateList();
    }
  };
  @Output() selectChange = new EventEmitter<DashboardTransferItem>()
  @Output() selectAllChange = new EventEmitter<DashboardTransferItem[]>()
  constructor(
    private commonService: CommonService
  ) { }

  ngOnInit(): void {
  }

  searchChange = debounce(() => {
    this.updateList();
  }, 300)

  updateList() {
    const my = [];
    const others = [];
    this.all = this.list.filter(i => {
      if (this.text && !i.title.toLowerCase().includes(this.text)) {
        return false
      }
      if (i.creator === this.commonService.username) {
        my.push(i)
      } else {
        // if (!this.commonService.isSuperman()) {
        //   i.disabled = true;
        // }
        others.push(i)
      }
      return true;
    })
    this.my = my;
    this.others = others;
  }

  checkedChange(item) {
    this.selectChange.emit(item);
  }
  checkAllChange(items: DashboardTransferItem[]) {
    this.selectAllChange.emit(items)
  }
}
