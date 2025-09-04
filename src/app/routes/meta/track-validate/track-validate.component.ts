import {ChangeDetectorRef, Component, OnDestroy} from '@angular/core';
import {TrackServerReqService} from "../../../core/services/track-server-req.service";
import {Subscription} from "rxjs";
import {trackPolling} from "../../../shared/utils/polling";
import {
  AppScheme,
  BusinessLabelDetail,
  DeviceIdInfo, EventFrom, EventType,
  EventValidationInfo,
  ITrackEvent,
  TrackEventFormValue
} from "../../../interface/track-meta";
import {dateMoment} from "../../../shared/tt-chart/chart/utils";
import {FormBuilder} from '@angular/forms';
import {NzCodeEditorComponent} from "ng-zorro-antd/code-editor";
import {NzMessageService} from 'ng-zorro-antd';
import {eventTypeList, getEventTypeName, getValueFromJSON} from "../common-utils";
import {environment} from "../../../../environments/environment";
import { MetaService } from 'src/app/core/services/meta.service';

@Component({
  selector: 'app-track-validate',
  templateUrl: './track-validate.component.html',
  styleUrls: ['./track-validate.component.less']
})
export class TrackValidateComponent implements OnDestroy {
  form = this.fb.group({
    eventName: [''], // "事件标识名称",
    eventType: [[],], // "事件中文名称",
    businessType: [[]],
    time: [[]],
  })

  AppScheme = AppScheme;
  userId: any = ''
  projectId: number
  inputFlag: boolean = false
  trackUrl = ''
  started = false;
  start = new Date();
  end = null;
  countdown = 20;
  loading: boolean = false;
  detailLoading: boolean = false;
  listOfData = [];
  trackEventList:ITrackEvent[] = [];
  list: EventValidationInfo[] = [];
  filteredList: EventValidationInfo[] = [];
  verifyResultList : EventValidationInfo[] = [];
  checkedItems: EventValidationInfo[] = [];
  eventRegisterItem: TrackEventFormValue
  eventRegisterItemStr: string;
  businessList:BusinessLabelDetail[];
  verifyDesc:string;
  testResult = [
    {value:1,text:'通过'},
    {value:0,text:'失败'}
  ];
  searchOption = [];
  focus = false;
  resultField = ''
  defaultShowKey=['deviceId','eventName','eventType','label', 'kwargs', 'logTime', 'verifyResult','verifyDesc','imgUrl','action'];
  columns = [
    // todo
    {key: 'deviceId',name:'用户ID'},
    {key: 'appName', name: '业务名称'},
    {key: 'appSchema', name: '业务schema'},
    {key: 'reportId', name: 'reportId'},
    {key: 'eventDesc',name:'事件名称'},
    {key: 'eventName',name:'标识符'},
    {key: 'osName',name:'平台'},
    {key: 'eventType',name:'事件类型', format: (v: EventType) => getEventTypeName(v)},
    {key: 'verifyResult',name:'验证结果',useTableFilter:true,filter:this.testResult,filterFn: (value: string, data) => {
      return value.includes(data.verifyResult) && !!value
    },},
    {key: 'kwargs',name:'参数', format: (_, record) => {
      return this.isJSON(record.sourceLog[this.resultField]) ? getValueFromJSON(record.sourceLog, this.resultField,'') : JSON.stringify(getValueFromJSON(record.sourceLog, this.resultField,''))
    }},
    {key: 'verifyDesc',name:'验证结果原因'},
    {key: 'label',name:'业务'},
    {key: 'imgUrl',name:'图片信息'},
    {key: 'createTime',name:'创建时间'},
    {key: 'logTime',name:'日志上报时间'},
    {key:'action',name:'操作',width: '150px',fixed: true, disabledChangeVisible: true},]
  sourceLog: string;
  visible: boolean = false
  visibleJson: boolean = false
  paused = false;
  private pollingSub: Subscription;
  private subs: Subscription[] = [];
  eventTypeList = eventTypeList();

  constructor(
    private metaService: MetaService,
    private tsr: TrackServerReqService,
    private fb: FormBuilder,
    private msg: NzMessageService,
  ) {
    this.subs.push(
      tsr.appChange.subscribe(v => {
        this.projectId = v
        this.list = [];
        this.started = false;
        this.trackUrl = `${environment.hmr ? 'http://dw010.rw.momo.com:10001' : location.origin}/open-app/${this.tsr.currentApp.projectScheme}/${this.tsr.validateReportId}?validate=1`;
        this.startPolling();
        this.showId()
        this.getResultKey()
      }),
    )

    this.form.valueChanges.subscribe(v => {
      console.log(v);
      this.filterList()

    })
  }

  get scheme() {
    return this.tsr.currentApp.projectScheme;
  }

  get appId(){
    return this.tsr.currentApp.projectId
  }

  get factId(){
    return this.tsr.currentApp.factTableId
  }

  get showOptions(){
    const filterOptions = this.searchOption.filter(item => item.value.toLowerCase().indexOf(this.userId.toLowerCase()) === 0)
    return this.userId ? filterOptions : this.searchOption
  }

  ngOnInit() {
    this.startPolling()
    this.getBusinessList()
    this.showId()
    this.getTackEventList()
    this.searchOption = JSON.parse(window.localStorage.getItem('appSearchOption')) || []
  }

  ngOnDestroy() {
    this.pollingSub?.unsubscribe();

    while (this.subs.length) {
      this.subs.shift().unsubscribe();
    }

  }

  isJSON(str) {
    if (typeof str == 'string') {
      try {
        if (str.includes('{')) {
            JSON.parse(str)
            return true
        } else {
            return false
        }
        
      } catch (e) {
        return false
      }
    } else {
      return false
    }
  }

  getResultKey(){
    this.metaService.getTableInfo(this.factId).subscribe(v => {
       this.resultField = v?.json_columns[0]
    })
  }

  handleSearch(){
    let timer
    this.focus = false
    const has = this.searchOption.find(item => item.value === this.userId)
    if(this.userId !== ''){
        if(!has){
            this.searchOption.push({value:this.userId})
            window.localStorage.setItem('appSearchOption',JSON.stringify(this.searchOption))
        }
        //防抖
        if(timer) clearTimeout(timer)
        timer = setTimeout(()=>{
            // this.$emit('search',this.userId)
        },300)
    }
  }

  deleteOption(val){
    this.searchOption.splice(this.searchOption.findIndex(item=> item.value === val),1)
    window.localStorage.setItem('appSearchOption',JSON.stringify(this.searchOption))
  }


  getTackEventList(){
    this.tsr.getTrackEvent({eventFrom: [EventFrom.Custom], projectId: this.appId}).subscribe(value =>{
       if (value) {
        this.trackEventList = value.eventInfoList
       }
    })
  }

  startPolling() {
    let lastTime: Date;
    const timeArr = this.form.getRawValue().time || [];
    const hasTime = timeArr.length && timeArr.every(i => !!i);
    if (hasTime) {
      this.loading = true;
    }
    this.pollingSub?.unsubscribe();
    this.paused = false;
    this.pollingSub = trackPolling<DeviceIdInfo | { maxTime: string, dataInfo: EventValidationInfo[] }>(() => {
      this.loading = false;
      if (!this.started) {
        return this.tsr.getDeviceId()
      } else {
        const start = hasTime ? timeArr[0].getTime() : this.start;
        const end = hasTime ? timeArr[1].getTime() : this.end;
        return this.tsr.getEventValidationList(this.userId, start, end)
      }
    })
      .subscribe((v: DeviceIdInfo | { maxTime: string, dataInfo: EventValidationInfo[] }) => {
        if (!v) {
          return
        }
        if (!this.started && (v as DeviceIdInfo).deviceId) {
          this.started = true;
          this.userId = (v as DeviceIdInfo).deviceId;
          this.startCountDown();
          return
        }
        v = v as { maxTime: string, dataInfo: EventValidationInfo[] }
        // if (v.maxTime) {
        //   lastTime = dateMoment(v.maxTime + 1000).toDate();
        // }
        if (v.dataInfo.length) {
          v.dataInfo = v.dataInfo.map(e =>{
            const variable = this.trackEventList.find(i => i.eventName === e.eventName)?.variable
            return {...e,variable:variable || []}
          })
        }
        if (hasTime) {
          this.list = v.dataInfo
          this.pollingSub.unsubscribe();
        } else {
          this.list = v.dataInfo
        }
        if (this.list.length) {
          this.countdown = -1;
        }
        this.filterList();
      })

  }

  private intervalT: any
  startCountDown() {
    this.countdown = 20;
    clearInterval(this.intervalT);
    this.intervalT = setInterval(() => {
      this.countdown--;
      if (this.countdown < 0) {
        clearInterval(this.intervalT)
      }
    }, 1000)
  }

  startValidate() {
    this.inputFlag = false
    this.started = false
    this.start = new Date()
    if (!this.userId) {
      this.msg.error('请输入user_id')
      return
    }
    this.handleSearch()

    this.tsr.startRegister(this.userId).subscribe(v => {
      if (v) {
        this.inputFlag = true
        this.started = true
        this.startCountDown();
      }
    })
  }

  filterList() {
    const values = this.form.getRawValue();
    this.filteredList = this.list.filter(item => {
      return (!values.eventName || item.eventName?.includes(values.eventName))
        && (!values.eventType?.length || values.eventType.includes(item.eventType))
        && (!values.businessType?.length || values.businessType.some(i => item.label?.includes(i)))
    })
    this.verifyResultList = this.filteredList.filter(i => i.verifyResult === 1)
  }

  searchFn() {
    this.filteredList = []
    this.verifyResultList = []
    this.startPolling();
  }

  getBusinessList() {
    this.tsr.getBusinessLabels().subscribe(v => {
      this.businessList = v;
    })
  }

  showEventRegister(item: EventValidationInfo) {
    this.visible = true
    this.detailLoading = true
    this.listOfData = this.list.find(i => i.eventName === item.eventName).variable.map((ii) => {
      return  {
        eventId:item.id,
        id: ii.variableId,
        name: ii.variableDesc,
        remark: ii.variableRemark,
        updateTime: ii.updateTime,
        identification: ii.variableName,
        relationDesc:ii.relationDesc,
        enums:ii.enums
      } 
    }
  );
    this.tsr.getTrackDetailList(item.eventName).subscribe(v => {
      this.eventRegisterItem = v || {};
     if (v) {
      this.eventRegisterItem.eventRemark = getValueFromJSON(v?.eventRemark,'eventRemark','')
     } else {
      this.eventRegisterItem.eventRemark = ''
      this.msg.info('埋点事件注册信息未知')
     }
      this.detailLoading = false
    }, error => {
      this.detailLoading = false
    })

  }

  showEventJson(item: EventValidationInfo) {
    this.visibleJson = true
    try {
      this.sourceLog = JSON.stringify(JSON.parse(item.sourceLog), null, '\t');
    } catch (e) {
      console.error(e)
      this.sourceLog = item.sourceLog;
    }
  }

  updateEditorLayout(editorComp: NzCodeEditorComponent) {
    setTimeout(() => {
      console.log(editorComp)
      editorComp.layout();
    }, 1000)
  }

  showId() {
    if (this.tsr.currentApp?.projectScheme == AppScheme.GouGou) {
      this.columns[0].name ='用户ID'
    } else {
      this.columns[0].name = '设备ID'
    }
  }

  backRegister() {
    this.started = false
    this.userId = ''
    this.list = [];
    this.tsr.createValidateReportKey();
    this.trackUrl = `${environment.hmr ? 'http://dw010.rw.momo.com:10001' : location.origin}/open-app/${this.tsr.currentApp.projectScheme}/${this.tsr.validateReportId}?validate=1`;
    this.startPolling();
  }

  matchEventType(params){
    return this.eventTypeList.find(item=>item.value === params)
  }


  stop() {
    this.pollingSub.unsubscribe();
  }

  formatJson(item){
    return JSON.parse(item).map(i=>{
      return i.desc
    })
  }

  deleteAll(){
    this.list = []
    this.start = new Date()
    this.filterList()
  }

  pauseFn(){
    this.pollingSub.unsubscribe();
    this.paused = true;
  }

}
