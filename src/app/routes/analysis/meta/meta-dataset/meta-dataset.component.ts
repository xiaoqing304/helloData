import { Component, OnInit } from '@angular/core';
import { CommonService } from 'src/app/core/services/common.service';
import { NzMessageService } from 'ng-zorro-antd/message';
import { Router } from '@angular/router';
import {TtI18nBase} from "../../../../shared/i18n/tt-i18n.base";
import {I18nService} from "../../../../core/services/i18n.service";
import {FormModalService} from "../../../../shared/form-modal/form-modal.service";
import {MetaService} from "../../../../core/services/meta.service";

@Component({
  selector: 'app-meta-dataset',
  templateUrl: './meta-dataset.component.html',
  styleUrls: ['./meta-dataset.component.css']
})
export class MetaDatasetComponent extends TtI18nBase implements OnInit {
  datasetList: any = [];
  origin: any = [];
  searchKey = '';

  constructor(
    private commonService: CommonService,
    private message: NzMessageService,
    private router: Router,
    private formModalService: FormModalService,
    private metaService: MetaService,
    protected i18nService: I18nService
  ) {
    super(i18nService)
  }

  ngOnInit() {
   this.getList();
  }

  get isSuperman() {
    return this.commonService.isSuperman();
  }

  getList() {
    this.commonService.getDatasetCache(true).subscribe(v => {
      this.origin = v;
      this.onSearch();
    });
  }

  explore(tableId, tableName) {
    this.router.navigate(['/analysis/explore'], { queryParams: { table_id: tableId, table_name: tableName, type: 'meta' } });
  }

  edit(data) {
    this.formModalService.showDataBaseModal(data).subscribe(v => {
      if (v.status === "SUCCESS") {
        this.message.success('编辑成功');
        this.commonService.clearDatasetCache();
        this.getList();
      }
    })
  }

  createDatabase() {
    this.formModalService.showDataBaseModal().subscribe(v => {
      if (v.status === "SUCCESS") {
        this.message.success('创建成功');
        this.commonService.clearDatasetCache();
        this.getList();
      }
    })
  }

  deleteDatabase(id: number) {
    this.metaService.deleteTable(id).subscribe(v => {
      this.message.success('删除成功');
      this.commonService.clearDatasetCache();
      this.getList();
    }, error => {
      this.message.error('删除失败');
    })
  }

  linkLookup(id: number) {
    this.formModalService.showLinkLookupTableModal(id).subscribe(v => {
      if (v.status === "SUCCESS") {
        this.message.success('关联成功');
        this.commonService.clearDatasetCache();
        this.getList();
      }
    }, error => {
      this.message.error('删除失败');
    })
  }

  onSearch() {
    this.datasetList = this.searchKey ? this.origin.filter(i => [i.alias, i.name, i.type].join('     ').includes(this.searchKey)) : this.origin;
  }
}
