import { ViewChild, ChangeDetectorRef, Component, OnChanges, SimpleChanges, OnInit, Input, EventEmitter, Output } from '@angular/core';
import { Router } from '@angular/router';
import { TrackServerReqService } from 'src/app/core/services/track-server-req.service';
import { ITrackEvent, CorrelationItem, VariableListItem, EventFormInfo } from "../../../../interface/track-meta";
import { getValueFromJSON, transformArray } from '../../common-utils';

@Component({
  selector: 'app-variable-draw',
  templateUrl: './variable-draw.component.html',
  styleUrls: ['./variable-draw.component.less']
})
export class VariableDrawComponent implements OnInit {

  constructor(
    private cd: ChangeDetectorRef,
    private router :Router,
    private tsr:TrackServerReqService
  ) {

  }
  currentOptions: CorrelationItem[];
  visible = false;
  eventVersionList :EventFormInfo[] = []
  tableDataChange = false;
  @Input() eventInfo: VariableListItem | ITrackEvent | any;
  @Input() listOfData: CorrelationItem | any;
  @Input() showSave:boolean;
  @Input() pageType:string;
  @Input() allSelect: any = [];
  @Output() clickSave = new EventEmitter<any[]>()
  @Output() clickCancel = new EventEmitter<any[]>()
  @Output() clickVersion = new EventEmitter()
  @Input() isSource = true
  @ViewChild('trackForm') trackForm;
  @ViewChild('trackList') trackList;


  ngOnInit(): void {
    this.getEventVersionList()
  }

  get isDiff(){
    return location.href.includes('user-track-version')
  }

  get eventId(){
    return this.eventInfo.eventId
  }

  statusChange(params) {
    this.showSave = params.dirty && params.valid;
    this.cd.detectChanges();
  }
  correlationChange(value) {
    this.showSave = value;
    this.tableDataChange = true
    this.cd.detectChanges();
  }
  cancelFn() {
    this.clickCancel.emit()
    this.trackForm.resetForm(this.eventInfo)
    this.trackList.setList(this.listOfData)
    this.showSave = false;
  }
  saveFn() {
    this.showSave = false;
    this.clickSave.emit({
      ...this.eventInfo,
      ...this.trackForm.form.value,
      _refId: this.trackList.getRes(),
      // ...this.trackList.
    })
  }

  diffVersionFn(version:string){
    this.router.navigate([`/meta/user-track-version`,this.eventId],{queryParams: {compare_version:version}}) 
    this.visible = false
    this.clickVersion.emit()
  }

  getEventVersionList(){
    if (!this.eventId) return 
     this.tsr.getEventVersionById(this.eventId).subscribe(v =>{
      this.eventVersionList  = transformArray(v);
     })
  }

  getEventTestResult(event,key:string){
    return getValueFromJSON(event.eventRemark,key,'') === 'true'
  }
}


 
