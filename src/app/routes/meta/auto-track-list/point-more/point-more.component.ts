import { Component, OnInit, EventEmitter, Output, Input, ViewChild } from '@angular/core';
import {TrackEventFormValue,ITrackEvent} from "../../../../interface/track-meta";
import {AutoTrackService} from "../auto-track-view/auto-track.service";
import {catchError, filter, map, mergeMap} from "rxjs/operators";
import {NzMessageService} from "ng-zorro-antd";
import {TrackServerReqService} from "../../../../core/services/track-server-req.service";
import {getClientSourceName, getEventStatusName, getEventTypeName} from "../../common-utils";

@Component({
  selector: 'app-point-more',
  templateUrl: './point-more.component.html',
  styleUrls: ['./point-more.component.less']
})
export class PointMoreComponent implements OnInit {
  @Input() pointMore: TrackEventFormValue;
  @Output() clickSave = new EventEmitter<any[]>()
  @ViewChild('trackForm') trackForm;

  visible = false;
  savaLoading: boolean = false;
  showSave: boolean = false;
  valid: boolean = false;
  list = [{
    title: '截图',
    key: 'imgUrl',
    type: 'img'
  },{
    title: '单元类型',
    key: 'eventSource'
  },{
    title: '事件类型',
    key: 'eventType',
    format: getEventTypeName
  },{
    title: '平台',
    key: 'clientSource',
    format: getClientSourceName
  },{
    title: '状态',
    key: 'eventStatus',
    format: getEventStatusName
  },{
    title: '创建时间',
    key: 'createTime'
  },{
    title: '更新时间',
    key: 'updateTime'
  },{
    title: '创建人',
    key: 'createName'
  }]
  // imgUrl: string = '';

  constructor(
    private message: NzMessageService,
    private tsr: TrackServerReqService
  ) {

   }

  ngOnInit(): void {
    console.log(this.pointMore, 58)
  }
  savaForm() {
    this.savaLoading = true;
    if(this.valid) {

      const params = this.trackForm.transEditForm();
      this.tsr.postTrackEvent(params).subscribe(
        res => {
         this.clickSave.emit()
         this.message.success('操作成功');
         this.savaLoading = false;
         this.showSave = false;
         this.getDetailById();
         // 没有更新pointmap

        },
        error => {
          this.savaLoading = false;
          this.message.error('失败，' + error.toString());
        }
      )
    }
  }
  getDetailById() {
    this.tsr.getEventDetailById(this.pointMore.eventId).subscribe((res: ITrackEvent | null) => {
      // 更新局部变量
      for(let j in this.pointMore) {
        if(j !== 'label') {
          this.pointMore[j] = res[j] || this.pointMore[j]
        }
      }
      // this.pointMore.forEach(item => {

      // })

      // this.pointMore = res;
      // this.pointMore.updateTime = res.updateTime;
    })
  }
  initForm() {
    this.trackForm.resetForm(this.pointMore)
  }
  formStatus(params) {
    this.showSave = params.dirty && params.valid;
    this.valid = params.valid;
  }
  saveTag() {
    this.clickSave.emit()
  }
  deleteTag(item) { //删除标签
    this.tsr.changeEventsBusiness([this.pointMore.eventId], [], [item.labelId]).subscribe(
      res => {
       this.pointMore.label.splice(this.pointMore.label.findIndex(i => i.labelId === item.labelId), 1);
       this.message.success('操作成功');
        this.clickSave.emit()
      },
      error => {
        this.savaLoading = false;
      }
    )
  }

}
