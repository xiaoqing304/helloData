import { ChangeDetectorRef, Component, EventEmitter, Input, OnInit, Output} from '@angular/core';
import {Router} from "@angular/router";
import {FormBuilder, Validators} from "@angular/forms";
import {TrackServerReqService} from "../../../core/services/track-server-req.service";
import {EventFormInfo} from "../../../interface/track-meta";
import _ from 'lodash';
import {clientSourceList, eventTypeList, getValueFromJSON} from "../common-utils";
import { copyFn } from 'src/app/shared/tt-chart/chart/utils';
import { NzMessageService } from 'ng-zorro-antd';

@Component({
  selector: 'app-event-detail',
  templateUrl: './event-detail-form.component.html',
  styleUrls: ['./event-detail-form.component.less']
})
export class EventDetailFormComponent implements OnInit {
  @Output() clickSave = new EventEmitter<any[]>()

  constructor(
    private fb: FormBuilder,
    private cd:ChangeDetectorRef,
    private tsr:TrackServerReqService,
    private messageService: NzMessageService
  ) {

   }

   eInfo: EventFormInfo | any;
   androidClient :boolean
   iosClient :boolean 
   eventItem : EventFormInfo | any;
  @Output() statusChange = new EventEmitter<{dirty: boolean, valid: boolean}>()
  @Input() set eventInfo(v: EventFormInfo) {
    this.setForm(v)
    this.imageList= this.eInfo.imgUrl;
    this.eventItem = v
    this.initForm()
  };
  @Input() set correlationChange(v){
    if (v) {
     this.removeResult()
    }
  }
  @Input() isDraw:any;
  @Input() diff:boolean
  get eventInfo(){
    return this.eventItem
  }
  
  get isDiff(){
    return location.href.includes('user-track-version') || location.href.includes('track-validate')
  }

  get isSnail(){
    return this.tsr.currentApp.projectScheme === 'snail'
  }

   notCheckImg = ['PU','BE','SC'];

  form = this.fb.group({
    eventName: [''],
    eventDesc:  ['',Validators.required],
    eventRemark:  ['',Validators.required],
    eventType: ['',Validators.required],
    label:[],
    clientSource:[[]],
    imgUrl:[[]],
    eventStatus: [''],
    pm:[''],
    product:[''],
    ios_developer:[''],
    ios_tester:[''],
    ios_test_result:[''],
    ios_develop_result:[''],
    android_developer:[''],
    android_tester:[''],
    android_test_result:[''],
    android_develop_result:[''],
    snailEventType:[''],
    snailPageId:[''],
    snailEventId:[''],
  })
  snailEventTypeList = ['pv','task','show','click']
  imageList:string[]=[]
  eventTypeList = eventTypeList()
  clientSourceList = clientSourceList()
  testResultList = [
    {label:'通过', value:'true'},
    {label:'失败',value:'false'}]
  ngOnInit(): void {
    this.statusChanges()  
    if (this.isDiff) {
      const controlNames = ['eventName','eventDesc','eventRemark']
      controlNames.forEach(control => {
        this.form.get(control).disable()
      })
    }
  }


  initForm() {
    this.form.reset(this.eInfo);
  }
  setForm(v) {
    const formInfo = Object.keys(v).reduce((cur,key) =>{
      if (!cur[key]) {
        cur[key] =  v[key]?.isDifferent ?  (v[key].value?? '') : v[key]
      }
      return cur
    },{})
    const clientSourceV = v?.clientSource?.value || v?.clientSource
    const imgV =  v?.imgUrl?.value || v?.imgUrl
    const tempArr =  Array.isArray(clientSourceV) ? clientSourceV : clientSourceV.split(',');
    this.androidClient = tempArr.includes('android') || false;
    this.iosClient =  tempArr.includes('ios') || false;
    const tempImgUrl = Array.isArray(imgV) ? imgV : imgV ? imgV.split(',') : '';
    this.eInfo = {
      ...formInfo,
      clientSource: tempArr,
      imgUrl: v.imgUrl? tempImgUrl : []
    };
  }

  isDifferent(key){
    if (this.eventItem) {
      return this.eventItem[key]?.isDifferent
    }else{
      return false
    }
  }

  saveTag() {
    this.clickSave.emit()
  }

  deleteTag(item) { //删除标签
    this.eInfo.label.splice(this.eInfo.label.findIndex(i => i.labelId === item.labelId), 1);
    this.statusChange.next({dirty:true, valid:true});
    this.clickSave.emit()
  }
  requiredChange(type): void {
    this.removeResult()
    if (this.notCheckImg.includes(type)) {
      this.form.get('imgUrl')!.clearValidators();
      this.form.get('imgUrl')!.markAsPristine();
      this.form.get('imgUrl')!.updateValueAndValidity();
    } else {
      this.form.get('imgUrl')!.setValidators(Validators.required);
      this.form.get('imgUrl')!.markAsDirty();
    }
  }


  statusChanges() {
    this.form.statusChanges.subscribe(v => {
      let {valid} = this.form;
      const currentForm = this.form.getRawValue();
      let dirty = false;
      let clientCom = _.isEqual(_.sortBy(currentForm.clientSource), _.sortBy(this.eInfo.clientSource));
      if (clientCom ) {
        ['eventName','eventType','eventRemark','eventDesc','label','pm','product','ios_developer','ios_tester','ios_test_result','ios_develop_result','android_developer','android_tester','android_test_result','android_develop_result'].forEach(key => {
          if(currentForm[key] !== this.eInfo[key]) {
            dirty = true
            valid = true
          }
        })
      }else{
        dirty = true
      }
      let tempUrl = typeof(currentForm.imgUrl) === 'string' ? currentForm.imgUrl.split(',') : []
      if (tempUrl.some(i => i instanceof File) || currentForm.imgUrl.length !== this.eInfo.imgUrl.length || currentForm.imgUrl.length === 1) {
        dirty = true;
        valid = true
      }
      this.statusChange.next({dirty, valid});
    })
  }

  clientChange(client:any[]){
    this.androidClient = client.includes('android') ? true : false
    this.iosClient = client.includes('ios') ? true : false
    this.removeResult()
  }

  saveTagEmit(params){
    this.statusChange.next({dirty:params.value, valid:true});
    this.clickSave.emit()
  }

  removeResult(){
    this.form.patchValue({ios_test_result:''})
    this.form.patchValue({android_test_result:''})
    this.form.patchValue({ios_develop_result:''})
    this.form.patchValue({android_develop_result:''})
    this.cd.detectChanges()
  }

  testResultValue(key){
    return this.form.get(key).value ? (this.form.get(key).value === 'true' ?  '通过' : '失败' ) : ''
  }

  copyEventName(){
    if (this.isSnail) {
      const value = this.form.get('snailEventType').value === 'pv' ? `snail-${this.form.get('snailEventType').value}-${this.form.get('snailPageId').value}` : `snail-${this.form.get('snailEventType').value}-${this.form.get('snailPageId').value}-${this.form.get('snailEventId').value}`
      copyFn(value)
    } else {
      copyFn(this.form.get('eventName').value)
    } 
    this.messageService.success('复制成功')
  }

}

