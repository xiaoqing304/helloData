import {Component, EventEmitter, Input, OnInit, Output} from '@angular/core';
import {DashboardTransferItem} from "../../interface";
import {CommonService} from "../../../../core/services/common.service";

@Component({
  selector: 'app-transfer-list-view',
  templateUrl: './transfer-list-view.component.html',
  styleUrls: ['./transfer-list-view.component.less']
})
export class TransferListViewComponent implements OnInit {


  @Input() mode: 'default' | 'clear' = 'default';
  @Input() dataList: DashboardTransferItem[] = [];
  @Input() showCate: boolean;
  @Input() disabled: boolean;
  @Output() checkItem = new EventEmitter<DashboardTransferItem>();
  @Output() checkAllChange = new EventEmitter<DashboardTransferItem[]>();
  constructor(
    private commonService: CommonService
  ) { }

  ngOnInit(): void {
  }

  get checkAll() {
    return this.dataList.length && this.dataList.every(i => i.checked);
  }
  get hasCheck() {
    return this.dataList.length && this.dataList.some(i => i.checked);
  }
  get indeterminate() {
    return this.hasCheck && !this.checkAll;
  }

  get username () {
    return this.commonService.username;
  }

  checkedChange(item: DashboardTransferItem) {
    this.checkItem.emit(item);
  }
  selectAll(checked: boolean) {
    this.checkAllChange.emit(this.dataList.filter(i => checked ? !i.checked : i.checked));
  }
  checkReverse() {
    this.checkAllChange.emit(this.dataList)
  }
}
