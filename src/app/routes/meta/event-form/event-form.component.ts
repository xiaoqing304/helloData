import {ChangeDetectorRef, Component, OnDestroy, OnInit, ViewChild} from '@angular/core';
import {FormBuilder, Validators, FormControl} from '@angular/forms';
import {NzMessageService, NzModalService, NzUploadComponent} from 'ng-zorro-antd';
import {UploadFile} from 'ng-zorro-antd/upload';
import {of, throwError} from 'rxjs';
import {TrackServerReqService} from 'src/app/core/services/track-server-req.service';
import {validateForm} from "../../../shared/utils/form";
import {map, mergeMap, tap} from "rxjs/operators";
import {ClientSource, CorrelationSelect, TrackEventFormValue} from "../../../interface/track-meta";
import {
  BusinessTagModalComponent
} from '../auto-track-list/business-tag-select/business-tag-modal/business-tag-modal.component';
import {clientSourceList, eventTypeList} from "../common-utils";
import {CorrelationListComponent} from "../events-variable/correlation-list/correlation-list.component";
import { copyFn } from 'src/app/shared/tt-chart/chart/utils';

@Component({
  selector: 'app-event-form',
  templateUrl: './event-form.component.html',
  styleUrls: ['./event-form.component.less']
})
export class EventFormComponent implements OnInit, OnDestroy {
  notCheckImg = ['PU','BE','SC'];

  validateForm = this.fb.group({
    eventDesc: ['', Validators.required], // 中文名
    eventName: ['', Validators.required], // 标记
    eventRemark: [''], // 备注
    eventType: ['', Validators.required],
    labelId: [[]],
    clientSource: [[], Validators.required],
    pm:[''],
    product:[''],
    ios_developer:[''],
    ios_tester:[''],
    ios_test_result:[''],
    android_developer:[''],
    android_tester:[''],
    android_test_result:[''],
    snailEventType:[''],
    snailPageId:[''],
    snailEventId:[''],
    imgUrl: [[]]
  })

  labelList = []
  testResultList = [
    {label:'通过', value:'true'},
    {label:'失败',value:'false'}];
  snailEventTypeList = ['pv','task','show','click']
  eventTypeList = eventTypeList()
  clientSourceList = clientSourceList('key')
  variableList: CorrelationSelect[] = []
  androidClient :boolean
  iosClient :boolean 
  @ViewChild(NzUploadComponent, {static: false}) uploadComp: NzUploadComponent
  @ViewChild(CorrelationListComponent, {static: false}) varListComp: CorrelationListComponent

  constructor(
    private fb: FormBuilder,
    private cdr: ChangeDetectorRef,
    private tsr: TrackServerReqService,
    private modal: NzModalService,
    private messageService: NzMessageService
  ) {
  }

  get isSnail(){
    return this.tsr.currentApp.projectScheme === 'snail'
  }

  ngOnInit(): void {
    this.getLabelList()
    this.tsr.getVariableList().subscribe(v => {
      this.variableList = v.map(item => ({
        id: item.variableId,
        name: item.variableDesc,
        remark: item.variableRemark,
        updateTime: item.updateTime,
        identification: item.variableName,
        selected: false
      }));
    })
  }

  ngOnDestroy() {
  }
  clientChange(client:any[]){
    this.androidClient = client.includes('android') ? true : false
    this.iosClient = client.includes('ios') ? true : false 
  }

  getLabelList() {
    this.tsr.getBusinessLabels().subscribe(res => {
      this.labelList = res
    })
  }

  requiredChange(type): void {
    if (this.notCheckImg.includes(type)) {
      this.validateForm.get('imgUrl')!.clearValidators();
      this.validateForm.get('imgUrl')!.markAsPristine();
      this.validateForm.get('imgUrl')!.updateValueAndValidity();
    } else {
      this.validateForm.get('imgUrl')!.setValidators(Validators.required);
      this.validateForm.get('imgUrl')!.markAsDirty();
    }

  }

  getFormValues() {
    const values = this.validateForm.getRawValue();
    values.eventName = !this.isSnail ? values.eventName : this.validateForm.get('snailEventType').value === 'pv' ? `snail-${this.validateForm.get('snailEventType').value}-${this.validateForm.get('snailPageId').value}` : `snail-${this.validateForm.get('snailEventType').value}-${this.validateForm.get('snailPageId').value}-${this.validateForm.get('snailEventId').value}`
    this.validateForm.patchValue({eventName:values.eventName})
    return validateForm(this.validateForm).pipe(mergeMap(valid => valid ? of(true) : throwError('填写有误')))
      .pipe(mergeMap(() => {
        if(!this.notCheckImg.includes(this.validateForm.value.eventType)) {
          const files = this.validateForm.getRawValue().imgUrl;
          return this.tsr.uploadImage(...files)
            .pipe(tap(_ => _, err => this.messageService.error(!files.length ? '请选择图片' : '图片上传错误')))
        }else {
          return of('')
        }
      }))
      .pipe(map(urls => {
        const values = this.validateForm.getRawValue();
        const personKeys = ['eventRemark','pm','product','ios_developer','ios_tester','ios_test_result','android_developer','android_tester','android_test_result']
        const descInfo = {}
        for (const key of personKeys) {
          descInfo[key] = values[key]
        }
        const variableId = this.varListComp.getRes()
        return {
          ...values,
          eventRemark:JSON.stringify(descInfo),
          variableId,
          imgUrl: urls || '',
          clientSource: values.clientSource.join(','),
          eventSource: 'custom', eventFrom: 'custom', eventStatus: 'newBuild', pageId: '', elementId: '',
        } as TrackEventFormValue
      }))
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
            this.tsr.createOrUpdateLabel(instance.tagForm.value).subscribe(
              v => {
                this.tsr.getBusinessLabels(true).subscribe(value => {
                  this.messageService.success('业务标签创建成功')
                  this.labelList = value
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

  copyEventName(){
    if (this.isSnail) {
      const value = this.validateForm.get('snailEventType').value === 'pv' ? `snail-${this.validateForm.get('snailEventType').value}-${this.validateForm.get('snailPageId').value}` : `snail-${this.validateForm.get('snailEventType').value}-${this.validateForm.get('snailPageId').value}-${this.validateForm.get('snailEventId').value}`
      copyFn(value)
    } else {
      copyFn(this.validateForm.get('eventName').value)
    }
    this.messageService.success('复制成功')
  }

}
