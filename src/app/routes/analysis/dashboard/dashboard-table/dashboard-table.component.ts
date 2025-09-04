import { Component, OnInit } from '@angular/core';
import {TtI18nBase} from "../../../../shared/i18n/tt-i18n.base";
import {I18nService} from "../../../../core/services/i18n.service";
import {DashboardService} from "../../../../core/services/dashboard.service";
import {DashboardInfo} from "../../../../interface/dashboard";
import {ColumnCfg} from "../../../../shared/common-table/common-table.component";
import * as moment from "moment";
import {CommonService} from "../../../../core/services/common.service";
import {FormModalService} from "../../../../shared/form-modal/form-modal.service";
import {NzMessageService} from "ng-zorro-antd";
import {TrackServerReqService} from "../../../../core/services/track-server-req.service";

const DS_KEY = '_DASHBOARD_LIST_MODE_'
enum ListMode {
  List = 'List',
  Card = 'Card'
}

@Component({
  selector: 'app-dashboard-table',
  templateUrl: './dashboard-table.component.html',
  styleUrls: ['./dashboard-table.component.less']
})
export class DashboardTableComponent extends TtI18nBase implements OnInit {

  list: DashboardInfo[] = [];
  tableCol: ColumnCfg[] = [
    {
      key: 'name', filter: 'fuzzy', ellipsis: true, filterWidth: '260px', clearTooltipAfterClick: true,
      filterFn: (value, data: DashboardInfo) =>
        String(data.dashboard_id + '$$' + data.name + '$$' + data.creator).toLowerCase()
          .includes(value?.trim().toLowerCase())
    },
    {key: 'chart_count', ellipsis: true, width: '10%'},
    {key: 'creator', ellipsis: true, width: '15%'},
    {key: 'create_time', width: '15%', sort: 'date', format: (value) => moment(value).format('YYYY-MM-DD')},
    {key: 'update_time', width: '15%', sort: 'date', format: (value) => moment(value).format('YYYY-MM-DD')},
    {key: 'default_dashboard', width: '8%'},
    {key: 'action', width: '10%'}
  ];
  actions =  [
    {
      icon: 'edit', title: this.i18nText('manage.table.Actions.Edit') || '编辑',
      handler: e => this.edit(e)
    },
    {
      icon: 'copy', title: this.i18nText('manage.table.Actions.Copy') || '复制',
      handler: e => this.copy(e)
    },
    {
      icon: 'share-alt',
      title: this.i18nText('manage.table.Actions.Share') || 'Share',
      handler: e => this.share(e)
    },
    {
      icon: 'delete',
      title: this.i18nText('manage.table.Actions.Delete') || 'Delete',
      confirm: this.i18nText('manage.table.Actions.Delete.tip') || '确定删除？',
      handler: e => this.delete(e)
    }
  ]
  loading = true;
  cardVisible = localStorage.getItem(DS_KEY) !== ListMode.List;
  setDefaultLoading = false;

  constructor(
    protected i18nService: I18nService,
    private dashboardService: DashboardService,
    private commonService: CommonService,
    private tsr: TrackServerReqService,
    private formModalService: FormModalService
  ) {
    super(i18nService)
  }

  ngOnInit(): void {
    this.fetchList();
  }

  allowEdit(item: DashboardInfo) {
    return item.creator === this.commonService.username || this.commonService.isSuperman();
  }

  isDefaultDashboard(id: string) {
    return this.commonService.userStyleSetting?.dashboard?.[this.tsr.currentApp.projectScheme] === id;
  }

  fetchList() {
    this.loading = true;
    this.dashboardService.listDashboard({ fetch_all: 1 }).subscribe(v => {
      this.loading = false;
      this.list = v.filter(i => i.status).map(i => {
        return {...i, action: this.actions.filter(action => action.icon === 'delete' ? this.allowEdit(i) : true)}
      });
    }, error => {
      this.loading = false;
      this.list = [];
    });
  }

  setDefaultDashboard(item: DashboardInfo) {
    this.setDefaultLoading = true;
    this.commonService.updateCustomSetting({
      ...this.commonService.userStyleSetting,
      dashboard: {
        ...this.commonService.userStyleSetting.dashboard,
        [this.tsr.currentApp.projectScheme]: item.dashboard_id
      },
      dashboard_id: this.isDefaultDashboard(item.dashboard_id) ? '' : item.dashboard_id
    }).subscribe(v => {
        this.setDefaultLoading = false
      }, error => {
        console.error(error);
        this.setDefaultLoading = false
      })
  }

  edit(item: DashboardInfo) {
    this.formModalService.showDashboardModal('Edit', item.dashboard_id).subscribe(v => {
      if (v.status === 'Success') {
        this.fetchList();
      }
    })
  }
  delete(item: DashboardInfo) {
    this.dashboardService.deletedDashboard(item.dashboard_id).subscribe(v => {
      this.fetchList();
    });
  }
  copy(item: DashboardInfo) {
    this.formModalService.showDashboardModal('Copy', item.dashboard_id).subscribe(v => {
      if (v.status === 'Success') {
        this.fetchList();
      }
    })
  }
  share(item: DashboardInfo) {
    this.formModalService.showShareModal(
      location.origin + '/analysis/dashboard/' + item.dashboard_id,
      this.i18nText('dashboard.controls.Share Dashboard')
    );
  }

  changeListMode() {
    this.cardVisible = !this.cardVisible
    localStorage.setItem(DS_KEY, this.cardVisible ? ListMode.Card : ListMode.List)
  }

}
