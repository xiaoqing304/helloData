import {Component, OnInit} from '@angular/core';
import {NzDrawerService, NzMessageService, NzModalService} from 'ng-zorro-antd';
import {map, mergeMap, tap} from 'rxjs/operators';
import {TrackServerReqService} from 'src/app/core/services/track-server-req.service';
import {ITrackEvent, EventFrom, BusinessLabelDetail, EventStatus, EventType} from 'src/app/interface/track-meta';
import {ColumnCfg} from 'src/app/shared/common-table/common-table.component';
import {EventFormComponent} from '../event-form/event-form.component';
import {VariableDrawComponent} from '../events-variable/variable-draw/variable-draw.component';
import {BehaviorSubject, forkJoin, of} from "rxjs";
import {ActivatedRoute, Router} from "@angular/router";

import {
  clientSourceList,
  getClientSourceName,
  getEventStatusColors,
  getEventStatusName,
  getEventTestResult,
  getEventTypeName,
  getValueFromJSON
} from "../common-utils";
import { downloadToExcel } from 'src/app/shared/utils/xlsx';
import { CommonService } from 'src/app/core/services/common.service';


@Component({
  selector: 'app-user-track',
  templateUrl: './user-track.component.html',
  styleUrls: ['./user-track.component.less']
})
export class UserTrackComponent implements OnInit {
  currentEvStr: string = '';
  appId: number
  EventStatus = EventStatus
  businessList = new BehaviorSubject<{ value: string | number, text: string }[]>([])
  isVisible: boolean = false
  showSave: boolean = false
  loading: boolean = false
  pointMore: ITrackEvent;
  list: ITrackEvent[] = [];
  checkedItems: ITrackEvent[] = [];
  allSelect: any[] = [];
  testResult = [
    {value:'true',text:'通过'},
    {value:'false',text:'失败'}
  ];
  developResult = [{value:'true',text:'完成'}]
  defaultShowKey = ['eventDesc', 'eventRemark', 'eventName', 'eventType', 'clientSource', 'createName', 'label', 'eventStatus','action']
  columns: ColumnCfg[] = [
    {
      key: 'eventDesc',
      name: '名称',
      filter: 'fuzzy',
      ellipsis: true,
      filterWidth: '260px',
      width: '150px',
      fixed: true,
      filterFn: (value, data) =>
        String(data.eventDesc
          + '$$' + data.eventName
          + '$$' + data.eventRemark
          + '$$' + data.eventId
          + '$$' + data.pageId
          + '$$' + data.elementId
        ).toLowerCase().includes(value?.trim().toLowerCase())
    },
    {key: 'eventRemark', name: '描述'},
    {key: 'eventName', name: '标识符'},
    {key: 'clientSource', name: '平台', useTableFilter: true, filter: clientSourceList('text'), format: getClientSourceName, filterFn: (values: string[], item: any) => values.some(i => item.clientSource.includes(i))},
    {key: 'eventType', name: '事件类型', useTableFilter: true, filter: 'select', format: getEventTypeName},
    {key: 'createName', name: '创建人', useTableFilter: true, filter: 'select'},
    {key: 'createTime', name: '创建时间'},
    {key: 'updateName', name: '最后更新人'},
    {key: 'updateTime', name: '最后更新时间'},
    {
      key: 'label', name: '业务', width: '120px',
      useTableFilter: true,
      filterFn: (value: number[], data: ITrackEvent) => data.label.some(label => value.includes(label.labelId)),
      filter: this.businessList.asObservable()
    },
    
    {key: 'eventStatus', name: '状态', width: '100px', useTableFilter: true,filter: 'select', format: getEventStatusName},
    {key:'ios_developer',name:'ios开发人员',useTableFilter: true,filter: 'select'},
    {key:'ios_tester',name:'ios测试人员',useTableFilter: true,filter: 'select'},
    {key:'android_developer',name:'安卓开发人员',useTableFilter: true,filter: 'select',},
    {key:'android_tester',name:'安卓测试人员',useTableFilter: true,filter: 'select'},
    {key:'ios_test_result',name:'ios测试结果',useTableFilter: true,filter:  this.testResult,
    filterFn: (value: string, data: ITrackEvent) => {
      return value.includes(data.ios_test_result) && !!value
    }, format:getEventTestResult},
    {key:'android_test_result',name:'android测试结果',useTableFilter: true,filter:  this.testResult,filterFn: (value: string, data: ITrackEvent) => value.includes(data.android_test_result),format:getEventTestResult}, 
    {key:'ios_develop_result',name:'ios开发进度',useTableFilter: true,filter:  this.developResult,filterFn: (value: string, data: ITrackEvent) => value.includes(data.ios_develop_result),format:getEventTestResult},
    {key:'android_develop_result',name:'android开发进度',useTableFilter: true,filter:  this.developResult,filterFn: (value: string, data: ITrackEvent) => value.includes(data.android_develop_result),format:getEventTestResult},  
    {key: 'action', name: '操作', width: '100px', fixed: true, disabledChangeVisible: true},
    
  ]
  eventInfo: {}
  
  constructor(
    private router: Router,
    private tsr: TrackServerReqService,
    private nzModalService: NzModalService,
    private nzMessageService: NzMessageService,
    private modal: NzModalService,
    private draw: NzDrawerService,
    private route:ActivatedRoute
  ) {
    tsr.appChange.subscribe(v => {
      this.appId = v
      this.getTableList()
      this.getSelect()
      this.getBusinessList()
    })
  }
  get projectId(){
    return this.tsr.currentApp.projectId
  }
  get isSnail(){
    return this.tsr.currentApp.projectScheme === 'snail'
  }

  get drawId(){
    return this.route.snapshot.queryParams['drawId']
  }

  ngOnInit(): void {}

  getEventStatusColors = getEventStatusColors;
  getEventStatusName = getEventStatusName;

  getTableList() {
    this.loading = true;
    this.tsr.getTrackEvent({eventFrom: [EventFrom.Custom], projectId: this.appId}).subscribe(v => {
      
      this.list = v.eventInfoList.map(i =>{
        const personKeys = ['ios_developer','ios_tester','ios_test_result','android_developer','android_tester','android_test_result','ios_develop_result','android_develop_result']
        let pInfo = {}
        personKeys.forEach(key =>{
          pInfo[key] = getValueFromJSON(i.eventRemark,key,'')
        })
        return {
          ...i,
          desc:getValueFromJSON(i.eventRemark,'eventRemark',''),
          ...pInfo
        }
      });
      this.loading = false;
      if (this.drawId) {
        const event = this.list.find(i => i.eventId == this.drawId)
        this.showDraw(event)
      }
    }, err =>  this.loading = false)
  }

  getBusinessList() {
    this.tsr.getBusinessLabels(true).subscribe(labels => {
      this.businessList.next(labels.map(i => ({value: i.labelId, text: i.labelName})));
    })
  }

  isOwner = (item: ITrackEvent) => {
    return item.createName === this.tsr.ageisUserInfo.name;
  }

  showDrawer(item: ITrackEvent) {
    this.isVisible = true;
    this.pointMore = item;
  }

  createEvent() {
    const modal = this.modal.create({
      nzWidth: 900,
      nzTitle: '创建埋点事件',
      nzContent: EventFormComponent,
      nzComponentParams: {},
      nzOkLoading: false,
      nzOnOk: (instance: EventFormComponent) => {
        modal.updateConfig({nzOkLoading: true})
        instance.getFormValues()
          .pipe(mergeMap(params => this.tsr.postTrackEvent(params)
            .pipe(tap(_ => _, err => err?.toString() && this.nzMessageService.error(err.toString()))))
          ).subscribe(params => {
          modal.updateConfig({nzOkLoading: false})
          this.nzMessageService.success('保存成功')
          this.getTableList();
          modal.close()
        }, error => {
          modal.updateConfig({nzOkLoading: false})
          this.nzMessageService.error(error)
          console.error(error)
        })
        return false
      }
    });
  }

  clickInut(ev: ITrackEvent) {
    this.currentEvStr = JSON.stringify(ev);
  }

  saveEvent(ev: ITrackEvent|any , instance) {
    if (this.currentEvStr === JSON.stringify(ev)) {
      return false
    }
    const arr = ["projectId", "eventId", "pageId", "elementId", "eventSource", "clientSource", "eventType",
      "imgUrl", "eventName", "eventDesc", "eventRemark", "labelId", "variableId", 'eventFrom']
    const personKeys = ['eventRemark','pm','product','ios_developer','ios_tester','ios_test_result','android_developer','android_tester','android_test_result','ios_develop_result','android_develop_result']
    const params: any = {}
    for (const key of arr) {
      params[key] = ev[key]
    }
    const descInfo = {}
    for (const key of personKeys) {
      descInfo[key] = ev[key]
    }
    params.eventRemark = JSON.stringify(descInfo)
    params.labelId = ev.label?.map(i => i.labelId) || [];
    params.variableId = ev._refId ||  ev.variable?.map(i => ({variableId:i.variableId,relationDesc:i.relationDesc,enums:[] })) || [];
    params.clientSource = typeof(ev.clientSource) === 'string' ? ev.clientSource : ev.clientSource.join(',');
    if (this.isSnail) {
      params.eventName =  ev.snailEventType === 'pv' ? `snail-${ev.snailEventType}-${ev.snailPageId}` : `snail-${ev.snailEventType}-${ev.snailPageId}-${ev.snailEventId}`
    }
    let tempImgUrl = typeof(params.imgUrl) === 'string' ? params.imgUrl.split(',') : params.imgUrl;
    (
      tempImgUrl?.length && tempImgUrl.some(i => i instanceof File)
      ? forkJoin(tempImgUrl.map(i => typeof i === 'string' ? of(i) : this.tsr.uploadImage(i)))
          .pipe(map(i => i.join(',')), mergeMap(imgUrl => this.tsr.postTrackEvent({...params, imgUrl})))
      : this.tsr.postTrackEvent({...params, imgUrl: tempImgUrl.join(',')})
    ).subscribe(v   => {
      this.nzMessageService.success('保存成功')
      if (instance) {
        this.getTableList()
        instance.showSave = false;
        instance.eventInfo = ev;
      }
    },
    error=>{
      this.nzMessageService.error(error)
    })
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

  deleteLabel(data, item) {
    console.log(data);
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

  deleteFn(item: ITrackEvent | ITrackEvent[]) {
    this.nzModalService.confirm({
      nzTitle: '删除事件',
      nzContent: '您正在进行删除操作，删除后将无法正常上报数据，和无埋点事件相关的单图、留存和漏斗都会受到影响，被删除的无埋点事件将不能再用于分析，是否确定删除？',
      nzOnOk: () => {
        this.tsr.deleteEvent(Array.isArray(item) ? item.map(i => i.eventId) : [item.eventId])
          .subscribe(v => {
            this.checkedItems = [];
            this.getTableList()
          })
      }
    })
  }

  getSelect() {
    this.tsr.getVariableList().subscribe(v => {
      this.allSelect = v.map((item: any) => {
        return {
          id: item.variableId,
          name: item.variableDesc,
          remark: item.variableRemark,
          updateTime: item.updateTime,
          identification: item.variableName,
          relationDesc:item.relationDesc
        }
      })
    })
  }
  

  personStructInfo(str){
    const personKeys = ['eventRemark','pm','product','ios_developer','ios_tester','ios_test_result','android_developer','android_tester','android_test_result','ios_develop_result','android_develop_result']
    return personKeys.reduce((pre,cur) => {
      pre[cur] = getValueFromJSON(str.eventRemark,cur,'') 
      return pre
    },{})
  }

  showDraw(ev: ITrackEvent) {
    let newV = ev.variable.map((item,index) => {
        return  {
          eventId:ev.eventId,
          id: item.variableId,
          name: item.variableDesc,
          remark: item.variableRemark,
          updateTime: item.updateTime,
          identification: item.variableName,
          relationDesc:item.relationDesc,
          enums:item.enums
        } 
      }
    );
    let eventInfo = {
      ...ev,
      ...this.personStructInfo(ev)
    }
    if (this.isSnail) {
      const  [_,snailEventType,snailPageId,snailEventId] = ev.eventName.split('-')
      eventInfo = {...eventInfo,snailEventType,snailPageId,snailEventId} as any
     }
    const draw = this.draw.create({
      nzTitle: '详情',
      nzContent: VariableDrawComponent,
      nzContentParams: {
        eventInfo: eventInfo,
        showSave: this.showSave,
        allSelect: this.allSelect,
        pageType: 'eventType',
        listOfData: newV
      },
      nzWidth: 1000,
      nzClosable: true,
      nzHeight: "calc(100% - 55px)"
    });

    draw.afterOpen.subscribe(() => {
      const instance1 = draw.getContentComponent();
      instance1.clickSave.subscribe(v => {  
        if(![EventType.PU,EventType.BE,EventType.SC].includes(v.eventType)) {
          const temImg = Array.isArray(v.imgUrl) ? v.imgUrl.join(',') : v.imgUrl
          if(temImg.length === 0) {
            this.nzMessageService.error('图片不能为空')
            return false
          }
        }
        this.saveEvent(v, instance1)
        draw.close()
      },
      )
      instance1.clickCancel.subscribe(v => {
        instance1.listOfData = ev.variable
      })
      instance1.clickVersion.subscribe( v => {
        this.showSave = false
        draw.close()
      })
    });

  }

  goAnalysis(items: ITrackEvent[]) {
    const events = encodeURIComponent(JSON.stringify(items.map(i => i.eventName)));
    console.log(events);
    this.router.navigate([`/explore-analytics/event/${this.tsr.appId}`],
      {queryParams: {events}})
  }

  addLabelChange(list){
    this.getTableList()
  }

  download(){
    const eventId = this.checkedItems.map(e => e.eventId)
    downloadToExcel('埋点事件',eventId,this.tsr.currentApp.projectId)
  }

}
