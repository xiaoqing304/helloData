import { ChangeDetectorRef, Component, ElementRef, HostBinding, OnDestroy, OnInit, QueryList, ViewChild, ViewChildren } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { TrackServerReqService } from 'src/app/core/services/track-server-req.service';
import { CrowdService } from "src/app/core/services/crowd.service";
import moment from 'moment';
import { FormArray, FormBuilder, Validators } from '@angular/forms';
import { FieldCategory, TableField } from 'src/app/interface/base';
import { concat, forkJoin, of, Subscription} from 'rxjs';
import { CommonService } from 'src/app/core/services/common.service';
import { DashboardChart, DashboardInfo } from 'src/app/interface/dashboard';
import { EventAnalysisParam } from 'src/app/interface/query';
import { ChartItemComponent } from 'src/app/shared/chart-item/chart-item.component';
import {MetaService} from "../../../core/services/meta.service";
import {getUserEventChartParam} from "../../../shared/utils/userEventsChart";
import {timeOverrideToTimeField} from "../../../shared/utils/unit";
import { getEventTypeName } from '../../meta/common-utils';
import { concatMap, mergeMap, tap } from 'rxjs/operators';
import { DeviceService } from 'src/app/core/services/device.service';
import { NzMessageService, NzNotificationService } from 'ng-zorro-antd';
import {NzCodeEditorComponent} from "ng-zorro-antd/code-editor";


@Component({
  selector: 'app-crowd-event-flow',
  templateUrl: './crowd-event-flow.component.html',
  styleUrls: ['./crowd-event-flow.component.less']
})
export class CrowdEventFlowComponent implements OnInit{
  eventName = ''
  eventDate = []
  userInfo = []
  eventFlowList:any[] = []
  eventDetail = {}
  eventInfoKeys :string[] = []
  date : string = ''
  visibleJson :boolean = false
  sourceLog  = ''
  timeChange = {}
  filterFn = (v: TableField) => [FieldCategory.TrackEvent, FieldCategory.CircleEvent, FieldCategory.CombineEvent].includes(v.category_type);
  chart: DashboardChart = {
    title: "",
    view: "bar",
    status: 1,
    dashboard_id: "",
    chart_id: "",
    chart_size: 12,
    query_params: null,
    chart_params: "{}",
    query_info: '',
    create_time: 1689232669152,
    update_time: 1689232669152
  } as DashboardChart;
  loading = false
  eventType = []
  filterEvents = []
  originEventFlowList = []
  searchUserId = this.activatedRoute.snapshot.queryParams.user_id || ''
  form = this.fb.group({
    time: [{
      start_time_window: 'day',
      end_time_window: 'day',
      start_offset: -7,
      end_offset: 0
    }, Validators.required],
    steps: this.fb.array([]),
  })
  drawVisible = false
  detailVisible = false
  private appSub: Subscription;
  @ViewChildren('event') events: QueryList<ElementRef>;
  @ViewChild(NzCodeEditorComponent, {static: false}) editorComp: NzCodeEditorComponent;
  @ViewChild(ChartItemComponent, {static: false}) chartComp: ChartItemComponent
  @HostBinding('class.is_mobile') get isMobile () {
    return this.deviceService.isMobile;
  }

  constructor(
    private router:Router,
    private tsr: TrackServerReqService,
    private crowService:CrowdService,
    protected fb: FormBuilder,
    private commonService:CommonService,
    private metaService:MetaService,
    private activatedRoute: ActivatedRoute,
    private changeDetectorRef:ChangeDetectorRef,
    private msg:NzMessageService,
    private deviceService:DeviceService,
    private notice:NzNotificationService
  ) {
    this.appSub = tsr.appChange.pipe(mergeMap((appId,i)=>{
      if (i !== 0) {
        this.router.navigate(["/crowd/user-check"], {});
        return of([])
      }
      let schema = location.href.split("?")[1]?.split('&')[0].split('=')[1]
      return this.tsr.getAppList().pipe(tap(list=>{
        const app = list.find(i=>i.projectScheme === schema)
        if (!app) {
          this.router.navigate(["/crowd/event-flow"], {
            queryParams: {project:this.currentAppSchema,user_id:this.id}
          });
        }
        if (app.projectId !== appId) {
          this.tsr.changeCurrentApp(app.projectId,true)
        }
      }))

    })).subscribe(()=>{
      if (this.activatedRoute.snapshot.queryParams.user_id) {
        this.getUserInfo()
        this.getEventList()
      }
    })

  }

  get isHorizontal() {
    return this.deviceService.isHorizontal;
  }

  get stepArray(): FormArray {
    return this.form.get('steps') as FormArray
  }
  get appId() {
    return this.tsr.currentApp.projectId;
  }

  get currentAppSchema(){
    return this.tsr.currentApp.projectScheme;
  }

  get id(){
    return this.activatedRoute.snapshot.queryParams.user_id
  }

  get schema(){
    return this.activatedRoute.snapshot.queryParams.project
  }

  get isInitDate(){
    return JSON.stringify(this.form.getRawValue().time) === JSON.stringify({
      start_time_window: 'day',
      end_time_window: 'day',
      start_offset: -7,
      end_offset: 0
    }) ? true : false
  }
  get timezone(){
    return this.tsr.timezone
  }



  ngOnInit(): void {}


  ngAfterViewInit(){
    if (this.activatedRoute.snapshot.queryParams.user_id) {
      setTimeout(() => {
        try {
          this.query(null)
          this.chartComp?.loadData()
        } catch (error) {
          console.log(error);
        }
      }, 1000);
    }
  }

  ngOnDestroy() {
    this.appSub?.unsubscribe();
  }


 dateSort(property, bol) {
    return function(a, b) {
      var value1 = a[property];
      var value2 = b[property];
      if (bol) {
        // 升序
        return Date.parse(value1) - Date.parse(value2);
      } else {
        // 降序
        return Date.parse(value2) - Date.parse(value1)
      }
    }
  }


  getUserInfo(){
    this.loading = true;
    let user_id = this.searchUserId ? this.searchUserId : this.activatedRoute.snapshot.queryParams.user_id
    this.crowService.getUserInfo(user_id).subscribe(v=>{
      if (!v) return
      this.userInfo = v
    }, err => {
      this.loading = false;
    })
  }


  getEventList(){
      this.loading = true;
      const value = this.form.getRawValue()
      let user_id = this.searchUserId ? this.searchUserId : this.activatedRoute.snapshot.queryParams.user_id
      const {start, end} = timeOverrideToTimeField(value.time,this.timezone)
      let begin_date = moment(start.time).format('YYYY-MM-DD HH:mm:ss')
      let end_date = moment(end.time).format('YYYY-MM-DD HH:mm:ss')
      let event_names = []
      if (value.steps.length) {
        event_names = value.steps.map(item=>{
          return item.child_filters[0].dim.source_name
        })
      }
      forkJoin([
        this.crowService.getUserEventFlow(user_id,begin_date,end_date,event_names,[]),
        this.tsr.getEventList()
      ]).subscribe(value => {
        this.loading = false;
        const [val,v] = value
        this.eventFlowList = val?.result || []
        if (!val?.result?.length || !v.eventInfoList) return
        let allEvent = {}
        for (const e of v.eventInfoList) {
          allEvent[e.eventName] = e
        }
        let temArr = val.result.map(i=>{
          return {
            ...i,
            eventDetail:allEvent[i.事件名称]
          }
        })

        this.eventFlowList = temArr
        if(!this.eventFlowList.length){
          this.eventInfoKeys = []
          this.eventDetail = {}
          this.date = ''
          this.filterEvents = []
          this.originEventFlowList = []
          return
        }
        this.eventFlowList.sort(this.dateSort('事件时间',true))
        let initEventFlowDate =  this.eventFlowList[0]['事件时间'].split(' ')[0]
        this.date = initEventFlowDate
        this.eventFlowList = this.eventFlowList.filter(e=> e['事件时间']?.split(' ')[0] === initEventFlowDate)
        if (this.eventFlowList.length) {
          this.checkEventDetail(this.eventFlowList[0],0)
          this.detailVisible = false
        }
        this.originEventFlowList = this.eventFlowList
        this.filterEvents = Array.from(new Set(this.eventFlowList.map(e=>{
          return e.eventDetail ?  this.getEventType(e.eventDetail?.eventType) : '未知'
        }))).map(item=>({value:item,label:item}))
        this.changeDetectorRef.detectChanges()
      }, err => {
        this.loading = false;
      })
  }

  formatKeys(obj){
    return Object.keys(obj)[0]
  }

  formatValues(obj){
    return Object.values(obj)[0]
  }

  getEventType(type:string){
    return getEventTypeName(type)
  }



  checkEventDetail(e,index){
    this.eventFlowList.forEach((event,i)=>{
      let element = document.getElementById(`${i}`)
      if (i === index) {
        element && (element.style.backgroundColor = '#f0f6fd')
      }else{
        element && (element.style.backgroundColor = '#fff')
      }
    })

    e['图片信息'] = e.eventDetail ?  e.eventDetail.imgUrl : ''
    let eventInfo = {'图片信息':e['图片信息'],...JSON.parse(JSON.stringify(e))}
    delete eventInfo.eventDetail
    delete eventInfo.user_id
    this.eventDetail = eventInfo
    this.eventInfoKeys = Object.keys(eventInfo)
    this.changeDetectorRef.detectChanges()
    this.detailVisible = true
  }

  JsonView(){
    this.visibleJson = true
    this.detailVisible = false
    let detailInfoArr = {}
    try {
      for (const key in this.eventDetail) {
        detailInfoArr[key] = this.eventDetail[key]
      }
      this.sourceLog = JSON.stringify(detailInfoArr,null, '\t');
    } catch (e) {
      console.error(e)
    }
  }

  editorInit(editor) {
    setTimeout(() => this.editorComp.layout(), 500)
  }

  query(date){
    if (date) {
      this.form.patchValue({time:{start:date.start.time,end:date.end.time}})
    }
    let value = this.form.getRawValue()
    forkJoin([
      this.metaService.getTableInfo(this.tsr.currentApp.factTableId),
      this.commonService.getDimensionCache({table_id: '' + this.tsr.currentApp.factTableId}),
    ]).subscribe(([table, tableFields]) => {
      const actorKey = tableFields.find(i => i.actor_key)
      const timeKey = tableFields.find(i => i.time_key)
      let user_id = this.searchUserId ? this.searchUserId : this.activatedRoute.snapshot.queryParams.user_id
      const {start,end} = timeOverrideToTimeField(value.time,this.timezone)
      this.chart = getUserEventChartParam(table, start, end, timeKey, actorKey, user_id, value.steps)
      this.changeDetectorRef.detectChanges()
      setTimeout(() => {
        this.chartComp?.loadData()
      },500);
      this.getEventList()
    },error =>{
      this.notice.error('提示',error)
    }
    )

  }

  onChartClick(time){
    this.query(time)
  }


  goBack(){
    this.router.navigate(["/crowd/user-check"], {});
  }

  goTrackEvent(){
    this.router.navigate(["/meta/user-track"], {});
  }

  reSet(){
    this.form.patchValue({time:{
      start_time_window: 'day',
      end_time_window: 'day',
      start_offset: -7,
      end_offset: 0
    }})
    this.query(null)
  }

  filterEventFn(value :string){
    let eventFlowList = this.originEventFlowList
    let list = eventFlowList.filter(e=>{
        if (!value.length) {
          return eventFlowList
        }
        return value.includes(this.getEventType(e.eventDetail?.eventType) || '未知')
      })
    this.eventFlowList = list
  }

  searchByUserId(){
    if (!this.searchUserId) {
      this.msg.warning('请输入用户ID')
      return
    }
    this.userInfo = []
    this.eventInfoKeys = []
    this.eventDetail = {}
    this.router.navigate(["/crowd/event-flow"], {
      queryParams: {project:this.currentAppSchema,user_id:this.searchUserId}
    })
    this.getUserInfo()
    this.getEventList()
    this.query(null)
    this.changeDetectorRef.detectChanges()
  }




}
