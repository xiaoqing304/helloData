import {Component, EventEmitter, Input, OnChanges, OnInit, Output, SimpleChanges} from '@angular/core';
import {BusinessLabel, BusinessLabelDetail, EventsCombineInfo, ITrackEvent} from "../../../../interface/track-meta";
import {TrackServerReqService} from "../../../../core/services/track-server-req.service";
import {InputBoolean, NzMessageService, NzModalService} from "ng-zorro-antd";
import {BusinessTagModalComponent} from './business-tag-modal/business-tag-modal.component';

@Component({
  selector: 'app-business-tag-select',
  templateUrl: './business-tag-select.component.html',
  styleUrls: ['./business-tag-select.component.less']
})
export class BusinessTagSelectComponent implements OnChanges {
  visible = false;
  list: BusinessLabelDetail[] = []
  checked: Record<BusinessLabel['labelId'], boolean> = {};
  indeterminate: Record<BusinessLabel['labelId'], boolean> = {};
  @Input() events: ITrackEvent[] = []
  @Input() labels = []
  @Input() @InputBoolean() disabled = false;
  @Input() @InputBoolean() smallSize = false;
  @Input() trigger: 'click' | 'hover' = 'click';
  @Input() color = 'geekblue';
  @Input() isTemporarySave = false;//false标识暂时存放 不直接保存


  @Output() changed = new EventEmitter()
  @Output() saveTag = new EventEmitter()
  @Output() addTag = new EventEmitter()
  constructor(
    private tsr: TrackServerReqService,
    private Modal: NzModalService,
    private Msg: NzMessageService
  ) {
    tsr.appChange.subscribe(v => {
      this.getTags();
    })
  }

  ngOnInit() {

  }

  ngOnChanges(changes: SimpleChanges) {
  }

  getTags() {
    this.tsr.getBusinessLabels().subscribe(v => {
      this.list = v;
      this.updateStatus();
    })
  }

  checkItem(checked: boolean, item: BusinessLabelDetail) {
    this.indeterminate[item.labelId] = false;
  }

  updateStatus() {
    this.list.forEach(item => {
      this.checked[item.labelId] = !!this.events.length && this.events.every(ev => ev.label?.some(i => i.labelId === item.labelId));
      this.indeterminate[item.labelId] = !!this.events.length && !this.checked[item.labelId] && this.events.some(ev => ev.label?.some(i => i.labelId === item.labelId));
    })
  }
  updateTem() {
    let checkId = [];
    let checkList = []
    this.list.forEach(i => {
      if(this.checked[i.labelId]) {
        checkId.push(i.labelId)
        checkList.push({
          labelId:i.labelId,
          labelName:i.labelName,
        })
      }
    })
    this.changed.next({
      checkList,
      checkId
    })
    this.visible = false
    return
  }

  updateChecked() {
    if(this.isTemporarySave) {
      //如果是暂时存储
      this.updateTem()
      return
    }
    if (!this.events.length) {
      return
    }
    const existLabelIds = new Set(this.events.flatMap(i => i.label?.map(ii => ii.labelId) || []));
    let eventId = this.events.map(i => i.eventId);
    if (!eventId[0]) {
      eventId = this.events.map(i => i.id);
    }

    const remove = [];
    const add = [];
    this.list.forEach(i => {
      if (this.checked[i.labelId]) {
        add.push(i.labelId)
        this.events.forEach(ev => ev.label.every(l => l.labelId !== i.labelId) && ev.label.push(i))
      } else if (existLabelIds.has(i.labelId) && !this.indeterminate[i.labelId]) {
        remove.push(i.labelId)
        this.events.forEach(ev => {
          const idx = ev.label.findIndex(l => l.labelId === i.labelId)
          if (idx >= 0) {
            ev.label.splice(idx, 1)
          }
        })
      }
    })


    this.saveTag.emit({value:true})
    this.changed.next({eventId, add, remove})
    this.visible = false

  }

  createTag() { 
    const modal = this.Modal.create({
      nzTitle: '新建业务标签',
      nzContent: BusinessTagModalComponent,
      nzWidth: 500,
      nzMaskClosable: false,
      nzOkLoading: false,
      nzFooter: [
        {
          label: '取消',
          onClick() {
            modal.close();
          }
        },
        {
          label: '确认',
          type: 'primary',
          onClick: (instance: BusinessTagModalComponent) => {
            modal.updateConfig({nzOkLoading: true})
            if (!instance.tagForm.value.labelName) {
              this.Msg.error('请输入业务标签名称')
              return
            }
            this.tsr.createOrUpdateLabel(instance.tagForm.value).subscribe(
              v => {
                this.tsr.getBusinessLabels(true).subscribe(value => {
                  this.Msg.success('业务标签创建成功')
                  this.list = value
                  const newLabel = this.list.find(i => i.labelName === instance.tagForm.get('labelName').value) 
                  this.checked = {...this.checked,[newLabel.labelId]:true} 
                  let eventId = this.events.map(i => i.eventId);
                  if (!eventId[0]) {
                    eventId = this.events.map(i => i.id);
                  }
                  let add = []
                  for (const id in  this.checked ) {
                     if (this.checked[id]) {
                      add.push(parseInt(id))
                     }
                  }
                  this.tsr.changeEventsBusiness(eventId, add, []).subscribe(v => {
                    this.changed.next({eventId, add, remove:[]})
                    this.addTag.emit()
                    this.visible = false
                  }) 
                  modal.close();
                })
              },
              error => {
                console.log(error);
              }
            )
          }
        }
      ]
    })
  }

  emptyData() {

  }
}
