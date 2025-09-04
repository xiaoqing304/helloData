import { Component, OnInit ,KeyValueDiffers} from '@angular/core';
import { ActivatedRoute, ActivatedRouteSnapshot, Router } from '@angular/router';
import { NzDrawerService } from 'ng-zorro-antd';
import { TrackServerReqService } from 'src/app/core/services/track-server-req.service';
import {  ITrackEvent, TrackEventVersionInfo } from 'src/app/interface/track-meta';
import {  diffArray, getValueFromJSON, transformArray } from '../../common-utils';

@Component({
  selector: 'app-version-diff',
  templateUrl: './version-diff.component.html',
  styleUrls: ['./version-diff.component.less']
})
export class VersionDiffComponent implements OnInit {
  eventVersionList : TrackEventVersionInfo[] = []
  sourceTrackItem:TrackEventVersionInfo
  targetTrackItem:TrackEventVersionInfo
  allSelect = []
  visible = false
  sourceEventInfo = {};
  targetEventInfo = {};
  sourceListOfData = [];
  targetListOfData = []
  constructor(
    private drawer:NzDrawerService,
    private differs: KeyValueDiffers,
    private router:Router,
    private tsr:TrackServerReqService,
    private route:ActivatedRoute
  ) {}

  get isCompare(){
    return  location.href.includes('compare')
  }

  get eventId(){
    return parseInt(this.route.snapshot.params['id'])
  }

  get version(){
    return this.route.snapshot.queryParams['compare_version']
  }
  

  ngOnInit(): void {
    this.getAllSelect()
    this.initInfo()
  }

  initInfo(version?:number){
    if (!this.eventId) return
    this.tsr.getEventVersionById(this.eventId).subscribe(value => {
      if (value) {
          this.eventVersionList  = transformArray(value);
          this.sourceTrackItem = this.eventVersionList[0]
          this.targetTrackItem = this.eventVersionList.find(v => v.version.toString() == this.version)
          this.sourceEventInfo = this.formatParams(this.sourceTrackItem).eventInfo
          this.sourceListOfData = this.formatParams(this.sourceTrackItem).listOfData
          this.targetEventInfo = this.formatParams(this.targetTrackItem,true).eventInfo
          this.targetListOfData = this.formatParams(this.targetTrackItem,true).listOfData
      }
    })
  }

  getAllSelect() {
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

  personStructInfo(str:ITrackEvent){
    const personKeys = ['pm','product','ios_developer','ios_tester','ios_test_result','android_developer','android_tester','android_test_result']
    let obj = {}
    personKeys.forEach( key =>{
      obj[key] = getValueFromJSON(str.eventRemark,key,'')
    })
    return obj
  }

  diffEventInfo(sourceE:ITrackEvent,targetE:ITrackEvent) {
     const keys = ['eventName','eventType','eventDesc','clientSource','imgUrl']
     const personKeys = ['eventRemark','pm','product','ios_developer','ios_tester','ios_test_result','android_developer','android_tester','android_test_result']
     let obj = {}
     keys.forEach( key => {
      
      if (targetE[key] !== sourceE[key]) {
        obj[key] = {value : targetE[key],isDifferent:true}
      }else{
        obj[key] = targetE[key]
      }  
     })
     if (JSON.stringify(targetE.label.map(i => i.labelId)) !== JSON.stringify(sourceE.label.map(i => i.labelId))) {
      obj['label'] = {value : targetE.label,isDifferent:true}
     } else {
      obj['label'] = targetE['label']
     }
    personKeys.forEach(key =>{
      obj[ key] =  getValueFromJSON(sourceE.eventRemark,key,'') === getValueFromJSON(targetE.eventRemark,key,'') ? getValueFromJSON(targetE.eventRemark,key,'') :  {value :getValueFromJSON(targetE.eventRemark,key,''),isDifferent:true}
    })
     return obj
  }

  formatParams(ev:ITrackEvent,isTarget?:boolean){
    let targetEvent = {}
    if (isTarget) {
      targetEvent= this.diffEventInfo(this.sourceTrackItem,this.targetTrackItem)
    }
    const tData = this.targetTrackItem?.variable.map(item => {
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
    })
    const sData = this.sourceTrackItem?.variable.map(item => {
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

    const targetData = diffArray(tData,sData)
    const sourceData = diffArray(sData,tData)
    const listOfData = isTarget ? targetData : sourceData
    const eventInfo = isTarget ?  
    {
      ...targetEvent,
    } : 
    {
      ...ev,
      eventRemark:getValueFromJSON(ev?.eventRemark,'eventRemark',ev?.eventRemark),
      ...this.personStructInfo(ev) 
    } 
    return {eventInfo,listOfData}
  }

  diffVersionFn(version){
    this.router.navigate([`/meta/user-track-version/`,this.eventId],{queryParams: {compare_version:version}}) 
    this.visible = false
    this.initInfo(version)
  }

  rollBackVersion(version:number){
    this.sourceTrackItem = this.eventVersionList.find(i => i.version === version) 
    this.sourceEventInfo = this.formatParams(this.sourceTrackItem).eventInfo
    this.sourceListOfData = this.formatParams(this.sourceTrackItem).listOfData
    this.visible = false
  }

  cancelDiff(){
    this.router.navigate([`/meta/user-track`],{queryParams:{drawId:this.eventId}})
  }

  // compare(){
  //   const changes = this.differ.diff({ text1: '', text2: ''});
  //   if (changes) {
  //     const result = { added: [], removed: [], changed: [] };
  //     changes.forEachAddedItem(item => result.added.push(item.key));
  //     changes.forEachRemovedItem(item => result.removed.push(item.key));
  //     changes.forEachChangedItem(item => result.changed.push(item.key));
  //     this.diffResult = result;
  //   }
  // }
}
