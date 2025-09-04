import {Component, OnInit} from '@angular/core';
import {ColumnCfg} from "../../../shared/common-table/common-table.component";
import {formatNumber} from "../../../shared/utils/unit";
import * as moment from "moment";
import {map} from "rxjs/operators";
import {FunnelService} from "../../../core/services/funnel.service";
import {CrowdListItemModel} from "../../../interface/crowd";
import {TtI18nBase} from "../../../shared/i18n/tt-i18n.base";
import {I18nService} from "../../../core/services/i18n.service";
import {CommonService} from "../../../core/services/common.service";
import {FormModalService} from "../../../shared/form-modal/form-modal.service";
import {ActivatedRoute, Router} from "@angular/router";

@Component({
  selector: 'app-funnel-manager',
  templateUrl: './funnel-manager.component.html',
  styleUrls: ['./funnel-manager.component.css']
})
export class FunnelManagerComponent extends TtI18nBase implements OnInit {

  tableCol: ColumnCfg[] = [
    {key: 'id', sort: 'number', width: '8%', ellipsis: true},
    {
      key: 'name', filter: 'fuzzy', ellipsis: true, filterWidth: '260px',
      filterFn: (value, data) =>
        String(data.id + '$$' + data.name + '$$' + data.creator).toLowerCase()
          .includes(value?.trim().toLowerCase())
    },
    {key: 'creator', ellipsis: true, width: '14%'},
    {key: 'table', ellipsis: true, width: '14%', filter: "select"},
    {key: 'create_time', width: '14%', sort: 'date', format: (value) => moment(value).format('YYYY-MM-DD')},
    {key: 'update_time', width: '14%', sort: 'date', format: (value) => moment(value).format('YYYY-MM-DD')},
    {key: 'action', width: '14%'}
  ]
  allList: any[] = [];
  loading = true;

  constructor(
    private commonService: CommonService,
    private formModalService: FormModalService,
    private funnelService: FunnelService,
    private router: Router,
    private activatedRoute: ActivatedRoute,
    protected i18nService: I18nService
  ) {
    super(i18nService);
  }

  ngOnInit(): void {
    this.fetchFunnelList();
    const id = this.activatedRoute.snapshot.queryParams.id;
    if (id) {
      this.formModalService.showFunnelModal('Edit', id)
        .subscribe(v => v.status === 'Success' && this.fetchFunnelList());
    }
  }

  get isSuperman() {
    return this.commonService.isSuperman();
  }

  get username() {
    return this.commonService.username;
  }

  fetchFunnelList() {
    this.loading = true;
    this.funnelService.listFunnels({fetch_all: 1})
      .pipe(map(v => v.sort((a, b) => b.update_time - a.update_time)))
      .subscribe(v => {
      this.allList = v.map(i => ({
        ...i,
        action: [
          {
            icon: 'edit', title: this.i18nText('manage.table.Actions.Edit') || '编辑',
            handler: () => this.formModalService.showFunnelModal('Edit', i.id).subscribe()
          },
          {
            icon: 'bulb',
            title: this.i18nText('manage.table.Actions.Explore') || 'Explore',
            handler: () => {
              this.router.navigate(['/analysis/explore/funnel'], {queryParams: {type: 'funnel_view', id: i.id}})
            }
          },
          {
            icon: 'copy', title: this.i18nText('manage.table.Actions.Copy') || '复制',
            handler: () => this.formModalService.showFunnelModal('Copy', i.id)
              .subscribe(v => v.status === 'Success' && this.fetchFunnelList())
          },
          {
            icon: 'share-alt',
            title: this.i18nText('manage.table.Actions.Share') || 'Share',
            handler: () => {
              this.formModalService.showShareModal(
                location.origin + location.pathname + '?id=' + i.id,
                this.i18nText('funnel.modal.share.title') || 'Share Funnel'
              )
            }
          },
          {
            icon: 'delete',
            title: this.i18nText('manage.table.Actions.Delete') || 'Delete',
            confirm: this.i18nText('manage.table.Actions.Delete.tip') || '确定删除？',
            handler: () => {
              this.funnelService.deleteFunnel({funnel_id: i.id})
                .subscribe(v => this.fetchFunnelList())
            }
          }
        ]
      }));
      this.loading = false;
    })
  }

  newFunnel() {
    this.formModalService.showFunnelModal('New')
      .subscribe(v => v.status === 'Success' && this.fetchFunnelList())
  }


}
