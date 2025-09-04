import {Component, OnInit} from '@angular/core';
import {TrackServerReqService} from "../../../core/services/track-server-req.service";
import {EventFrom, EventStatus, ITrackEvent} from "../../../interface/track-meta";
import {ColumnCfg} from "../../../shared/common-table/common-table.component";
import {map} from "rxjs/operators";
import {NzMessageService, NzModalService} from "ng-zorro-antd";
import {BehaviorSubject} from "rxjs";
import {Router} from "@angular/router";
import {getClientSourceName, getEventStatusColors, getEventStatusName, getEventTypeName} from "../common-utils";
import axios from 'axios';
import { downloadToExcel } from 'src/app/shared/utils/xlsx';

@Component({
  selector: 'app-auto-track-list',
  templateUrl: './auto-track-list.component.html',
  styleUrls: ['./auto-track-list.component.less']
})
export class AutoTrackListComponent implements OnInit {
  currentEvStr: string = '';
  EventStatus = EventStatus;
  loading: boolean = false;
  businessList = new BehaviorSubject<{ value: string | number, text: string }[]>([])
  visible: boolean = false;
  pointMore: ITrackEvent;
  list: ITrackEvent[] = [];
  checkedItems: ITrackEvent[] = [];
  defaultShowKey = ['eventDesc', 'eventName', 'eventRemark', 'eventSource', 'eventType', 'label', 'eventSource', 'eventStatus', 'action']
  columns: ColumnCfg[] = [
    {
      key: 'eventDesc', name: '名称', width: '120px', filter: 'fuzzy', ellipsis: true, filterWidth: '260px',
      filterFn: (value, data) =>
        String(data.eventDesc
          + '$$' + data.eventName
          + '$$' + data.eventId
          + '$$' + data.pageId
          + '$$' + data.elementId
        ).toLowerCase().includes(value?.trim().toLowerCase())
    },
    {key: 'eventName', name: '标记', width: '120px'},
    {key: 'eventRemark', name: '描述'},
    {key: 'eventSource', name: '单元类型', width: '100px', useTableFilter: true, filter: 'select'},
    {key: 'eventType', name: '事件类型', width: '100px', useTableFilter: true, filter: 'select', format: getEventTypeName},
    {
      key: 'label', name: '业务', width: '120px',
      useTableFilter: true,
      filterFn: (value: number[], data: ITrackEvent) => data.label.some(label => value.includes(label.labelId)),
      filter: this.businessList.asObservable()
    },
    {key: 'clientSource', name: '平台', width: '100px', useTableFilter: true, filter: 'select', format: getClientSourceName},
    {key: 'eventStatus', name: '状态', width: '100px', useTableFilter: true, filter: 'select', format: getEventStatusName},
    {key: 'createName', name: '创建人', width: '120px', useTableFilter: true, filter: 'select'},
    {key: 'createTime', name: '创建时间', width: '110px', sort: 'date'},
    {key: 'updateTime', name: '更新时间', width: '110px', sort: 'date'},
    {key: 'imgUrl', name: '附件'},
    {key: 'trend', name: '数据趋势'},
    {key: 'eventId', name: 'ID', sort: 'number'},
    {key: 'pageId', name: '页面ID'},
    {key: 'elementId', name: '元素ID'},
    {key: 'action', name: '操作', width: '100px', fixed: true, disabledChangeVisible: true},
  ]

  constructor(
    private router: Router,
    private tsr: TrackServerReqService,
    private nzModalService: NzModalService,
    private nzMessageService: NzMessageService
  ) {
    tsr.appChange.subscribe(v => {
      this.getList()
      this.getBusinessList()
    })
  }

  getEventStatusColors = getEventStatusColors;
  getEventStatusName = getEventStatusName;
  ngOnInit(): void {
  }

  getList() {
    this.loading = true;
    this.tsr.getTrackEvent({eventFrom: [EventFrom.Circle]}).subscribe(v => {
      this.list = v.eventInfoList;
      this.loading = false;
    }, error => this.loading = false)
  }

  getBusinessList() {
    this.tsr.getBusinessLabels().subscribe(labels => {
      this.businessList.next(labels.map(i => ({value: i.labelId, text: i.labelName})));
    })
  }


  delete(item: ITrackEvent | ITrackEvent[]) {
    this.nzModalService.confirm({
      nzTitle: '删除事件',
      nzContent: '您正在进行删除操作，删除后将无法正常上报数据，和无埋点事件相关的单图、留存和漏斗都会受到影响，被删除的无埋点事件将不能再用于分析，是否确定删除？',
      nzOnOk: () => {
        this.tsr.deleteEvent(Array.isArray(item) ? item.map(i => i.eventId) : [item.eventId])
          .subscribe(v => {
            this.checkedItems = [];
            this.getList()
          })
      }
    })
  }

  isOwner = (item: ITrackEvent) => {
    return item.createName === this.tsr.ageisUserInfo.name;
  }

  showDraw(item: ITrackEvent) {
    this.visible = true;
    this.pointMore = item;
  }

  getTag(list) {
  }

  onDeleteLabel(data, item) {
    this.tsr.changeEventsBusiness([data.eventId], [], [item.labelId]).subscribe(
      res => {
        data.label.splice(data.label.findIndex(i => i.labelId === item.labelId), 1)
        this.nzMessageService.success('操作成功')
      },
      error => {
        console.log(error);

      }
    )
  }

  updateEventsStatus(status: EventStatus.Offline | EventStatus.Online, events: ITrackEvent[]) {
    this.nzModalService.confirm({
      nzTitle: status === EventStatus.Online ? '上线事件' : '下线事件',
      nzContent: status === EventStatus.Online ? '您正在进行上线操作，相关事件数据将开始上报，是否确定上报？' : '您正在进行下线操作，相关事件数据将停止上报，是否确定下线？',
      nzOnOk: () => {
        this.tsr.updateTrackEventsStatus(events.map(({eventId}) => ({eventId, status})))
          .subscribe(v => events.forEach(i => i.eventStatus = status))
      }
    })
  }

  clickInut(ev: ITrackEvent) {
    this.currentEvStr = JSON.stringify(ev);
  }

  // onDeleteLabel(ev: ITrackEvent, labelId: number) {
  //   this.tsr.changeEventsBusiness([ev.eventId], [], [labelId]).subscribe(
  //     res => {
  //       ev.label.splice(ev.label.findIndex(i => i.labelId === labelId), 1);
  //     }
  //   )
  // }


  saveEvent(ev: ITrackEvent) {
    if (this.currentEvStr !== JSON.stringify(ev)) {
      this.tsr.postTrackEvent({...ev, labelId: ev.label?.map(i => i.labelId) || []}).subscribe(v => {
        this.nzMessageService.success('保存成功')
      })
    }
  }

  goAnalysis(items: ITrackEvent[]) {
    const events = encodeURIComponent(JSON.stringify(items.map(i => i.eventName)));
    console.log(events);
    this.router.navigate([`/explore-analytics/event/${this.tsr.appId}`],
      {queryParams: {events}})
  }



  download(){
    const eventId = this.checkedItems.map(e => e.eventId)
    downloadToExcel('圈选事件',eventId,this.tsr.currentApp.projectId)
  }
}
