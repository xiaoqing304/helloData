import { Component, OnInit } from '@angular/core';
import {FilterService, PreFilter} from "../../../core/services/filter.service";
import {CommonService} from "../../../core/services/common.service";
import {NzMessageService} from "ng-zorro-antd";
import {FormModalService} from "../../../shared/form-modal/form-modal.service";
import {getUrlPrefix} from "../../../shared/utils/dictionary";
import {TtI18nBase} from "../../../shared/i18n/tt-i18n.base";
import {I18nService} from "../../../core/services/i18n.service";

@Component({
  selector: 'app-filter-manager',
  templateUrl: './filter-manager.component.html',
  styleUrls: ['./filter-manager.component.less']
})
export class FilterManagerComponent extends TtI18nBase implements OnInit {

  dataList: PreFilter[] = [];
  filteredFilter: PreFilter[] = [];
  searchParams = {
    status: 0,
    keywords: ''
  }
  loading = true;
  constructor(
    private filterService: FilterService,
    private commonService: CommonService,
    private nzMessageService: NzMessageService,
    private formModalService: FormModalService,
    protected i18nService: I18nService
  ) {
    super(i18nService)
  }

  get username() {
    return this.commonService.username;
  }

  ngOnInit(): void {
    this.fetchFilterList();
  }

  isSuperman() {
    return this.commonService.isSuperman();
  }

  fetchFilterList() {
    this.loading = true;
    this.filterService.getFilterList().subscribe(v => {
      this.dataList = v;
      this.filterData();
      this.loading = false;
    })
  }

  filterData() {
    this.filteredFilter = this.dataList.filter(i =>
      (this.searchParams.status === 1 || this.commonService.username === i.creator) &&
      (!this.searchParams.keywords.trim() || i.name.includes(this.searchParams.keywords.trim()))
    );
  }

  delete(data: PreFilter) {
    this.filterService.deleteFilter(data.id).subscribe(v => {
      this.nzMessageService.success('删除成功')
      this.fetchFilterList();
    })
  }

  edit(data?: PreFilter, isCopy?: boolean) {
    this.formModalService.showFilterModal(data, isCopy).subscribe(v => {
      if (v.status === 'SUCCESS') {
        this.fetchFilterList();
      }
    })
  }

  explore(data: PreFilter) {

  }

  share(data: PreFilter) {
    this.formModalService.showShareModal(`${getUrlPrefix()}${location.pathname}?id=${data.id}`, 'Share Filter')
  }
}
