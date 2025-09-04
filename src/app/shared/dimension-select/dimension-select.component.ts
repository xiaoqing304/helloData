import {Component, Input, OnInit} from '@angular/core';
import {FormControl} from "@angular/forms";
import {CommonService} from "../../core/services/common.service";
import {getNameZh, getUsage, tableFieldCompareWith} from "../utils/form";
import {getDimensionType} from "../utils/dictionary";
import {FormModalService} from "../form-modal/form-modal.service";
import {TableField} from "../../interface/base";

@Component({
  selector: 'app-dimension-select',
  templateUrl: './dimension-select.component.html',
  styleUrls: ['./dimension-select.component.css']
})
export class DimensionSelectComponent implements OnInit {

  private tableID: number | string;
  @Input() formCtl: FormControl;
  @Input() multiSize: number = 1;
  @Input() autoFetchDimsList: boolean = true;
  @Input() dimsFilter: (TableField) => boolean = () => true;
  @Input() placeholder: string;
  @Input() set dimsList (dims: TableField[]) {
    if (!this.autoFetchDimsList) {
      this.dimsOptionList = dims
    }
  }
  @Input() set tableId (val) {
    this.tableID = val;
    if (this.autoFetchDimsList) {
      this.fetchDimsList();
    }
  }

  dimsOptionList: TableField[] = [];
  loading = false;

  constructor(
    private formModalService: FormModalService,
    private commonService: CommonService
  ) { }

  ngOnInit() {
  }

  fetchDimsList () {
    if (!this.tableID) return;
    this.loading = true;
    this.commonService.getDimensionCache({table_id: String(this.tableID)}).subscribe(v => {
      this.dimsOptionList = v.filter((v) => this.dimsFilter(v));
      this.loading = false;
    }, error => {
      this.dimsOptionList = [];
      this.loading = false;
    })
  }


  getDimensionType(x) {
    return getDimensionType(x.field_type);
  }
  getUsage(x) {
    return getUsage(x);
  }
  getNameZh(x) {
    return getNameZh(x);
  }

  compareFn(c1: TableField, c2: TableField): boolean {
    return tableFieldCompareWith(c1, c2)
  }
  optionsFormatter (optionItem) {
    return {
      nzLabel: optionItem.alias,
      nzValue: optionItem
    }
  }
  filterFunc (optionItem) {
    return {
      nzLabel: getDimensionType(optionItem.field_type) + optionItem.alias,
      nzValue: optionItem
    }
  }
  showMetricInfo (ev, metric) {
    ev.stopPropagation();
    this.formModalService.showMetricModal('Edit', metric.id).subscribe()
  }
}
