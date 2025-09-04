import {Component, EventEmitter, Input, OnInit, Output} from '@angular/core';
import {ClientSource, EventFrom, EventSource, EventType, TrackEventFormValue} from "../../../../../../interface/track-meta";
import {Router} from "@angular/router";
import {FormBuilder, Validators} from "@angular/forms";
import {TrackServerReqService} from "../../../../../../core/services/track-server-req.service";
import {mergeMap, shareReplay} from "rxjs/operators";
import {InputBoolean, NzMessageService, NzModalService} from "ng-zorro-antd";
import {validateForm} from "../../../../../../shared/utils/form";
import {BusinessTagModalComponent} from "../../../business-tag-select/business-tag-modal/business-tag-modal.component";

@Component({
  selector: 'app-auto-track-form',
  templateUrl: './auto-track-form.component.html',
  styleUrls: ['./auto-track-form.component.less']
})
export class AutoTrackFormComponent implements OnInit {


  form = this.fb.group({
    eventId: [''],
    pageId: [''],
    elementId: [''],
    eventFrom: [EventFrom.Circle],
    eventSource: [EventSource.Page],
    clientSource: [ClientSource.Android],
    eventType: [EventType.PV],
    imgUrl: [''],
    eventName: ['', Validators.required], // "事件标识名称",
    eventDesc: ['', Validators.required], // "事件中文名称",
    eventRemark: ['', Validators.required],
    createName: [''],
    labelId: [[]], // 业务
    label: [], // 业务详情
  })

  ClientSource = ClientSource;
  businessList$ = this.trackServerReqService.getBusinessLabels().pipe(shareReplay(1))
  private eInfo: TrackEventFormValue;

  @Input() set eventInfo(v: TrackEventFormValue) {
    this.eInfo = v || {};
    this.initForm()
  };
  @Input() @InputBoolean() hideBusinessLabel = false;

  @Output() statusChange = new EventEmitter<{dirty: boolean, valid: boolean}>()
  constructor(
    private router: Router,
    private fb: FormBuilder,
    private modal: NzModalService,
    private messageService: NzMessageService,
    private trackServerReqService: TrackServerReqService
  ) {
    this.statusChanges()
  }

  ngOnInit(): void {
  }

  get isPage() {
    return this.form.get('eventSource').value as EventSource === EventSource.Page;
  }

  statusChanges() {
    this.form.statusChanges.subscribe(v => {
      const {valid} = this.form;
      const currentForm = this.form.getRawValue();
      let dirty = false;

      ['eventRemark','clientSource','eventName','eventDesc'].forEach(key => {
        if(currentForm[key] !== this.eInfo[key]) {
          dirty = true
        }
      })

      this.statusChange.next({dirty, valid});
    })
  }

  getFormValues() {
    const values = this.form.getRawValue();
    return {
      ...values,
      eventName: values.eventFrom === EventFrom.Circle ? values.eventName + '_' + values.clientSource : values.eventName
    }
  }

  initForm() {
    this.form.reset({
      ...this.eInfo,
      eventName: (this.eInfo.eventFrom || this.form.getRawValue().eventFrom) === EventFrom.Circle ?
        this.eInfo.eventName?.replace('_' + this.eInfo.clientSource, '') : this.eInfo.eventName
    });
  }

  resetForm(params) {
    this.eInfo = params;
    this.initForm();
    this.statusChanges()
  }

  transEditForm() {
    let value = this.getFormValues();
    return {
      ...value,
      labelId: value.label.map(x => x.labelId)
    }
  }


  validateForm() {
    return validateForm(this.form)
  }

  createTag() {
    const modal = this.modal.create({
      nzTitle: '新建业务',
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
              this.messageService.error('请输入业务名称')
              return
            }
            this.trackServerReqService.createOrUpdateLabel(instance.tagForm.value).subscribe(
              v => {
                this.businessList$ = this.trackServerReqService.getBusinessLabels(true).pipe(shareReplay(1))
                modal.close();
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
}
