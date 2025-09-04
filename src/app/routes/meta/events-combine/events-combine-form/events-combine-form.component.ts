import { Component, Input, OnInit } from '@angular/core';
import { AbstractControl, FormArray, FormBuilder, FormGroup, Validators } from '@angular/forms';
import { FieldCategory, FilterMode, FilterType, TableField, ViewStyle } from 'src/app/interface/base';
import { createEmptyFilterGroup, createFilterForm, patchFilterForm, tableFieldCompareWith, validateForm } from 'src/app/shared/utils/form';
import {TrackServerReqService} from 'src/app/core/services/track-server-req.service';
import { BusinessTagModalComponent } from '../../auto-track-list/business-tag-select/business-tag-modal/business-tag-modal.component';
import { NzMessageService, NzModalService } from 'ng-zorro-antd';
import { map, mergeMap, tap } from 'rxjs/operators';
import { of, Subscription, throwError } from 'rxjs';
import { MetaService } from 'src/app/core/services/meta.service';
import { EventsCombineDetailInfo } from 'src/app/interface/track-meta';
import { CdkDragDrop, moveItemInArray } from '@angular/cdk/drag-drop';
@Component({
  selector: 'app-events-combine-form',
  templateUrl: './events-combine-form.component.html',
  styleUrls: ['./events-combine-form.component.less']
})
export class EventsCombineFormComponent implements OnInit {
  @Input() set detailInfo(v :EventsCombineDetailInfo){
    this.resetForm(v)
  }

  validateForm = this.fb.group({
    name:['', Validators.required],
    labelId: [[]],
    description: [''], // 标记
    filter:this.fb.group({
      type: ['logical', Validators.required],
      operator: ['or', Validators.required],
      child_filters: this.fb.array([]),
    })
  })


  
  filterMode = FilterMode.OnlyEvent
  childFilterMode = FilterMode.CombineFilter
  labelList = []
  constructor(
    private fb: FormBuilder,
    private tsr:TrackServerReqService,
    private modal :NzModalService,
    private messageService :NzMessageService,
    private metaService :MetaService,

  ) { }

  get events() {
    return this.validateForm.get('events') as FormArray;
  }

  get tableId() {
    return this.tsr.currentApp.factTableId;
  }


  get stepArray(): FormArray {
    return this.validateForm?.get('filter.child_filters') as FormArray
  }


  ngOnInit(): void {
    this.getLabelList()

  }

  ngOnDestroy() {
  }

  stepValid(control: FormArray) {
    return !control.getRawValue().length ? {required: true} : null
  }

  toFormArray(control: AbstractControl): FormArray {
    return control as FormArray;
  }

  resetForm(v:EventsCombineDetailInfo) {
    patchFilterForm(this.fb, this.stepArray,v.filter.child_filters,true)
    
    if (v) {
      const values = {...v}
      const label = (values.labelId as any) = v.labelId?.map(i => ({labelId: i}));
      this.tsr.getBusinessLabels().subscribe(list => {
        label.forEach(i => {
          const exit = list.find(ii => ii.labelId === i.labelId);
          if (exit) Object.assign(i, exit);
        })
      })
      this.validateForm.reset(values)
    }
    
  }

  drop(event: CdkDragDrop<any[]>, arr: FormArray) {
    moveItemInArray(
      arr.controls,
      event.previousIndex,
      event.currentIndex
    );
    arr.patchValue(arr.controls.map(i => i.value))
  }

  deleteEvent(item){
    this.toFormArray(this.validateForm.get('filter.child_filters')).controls.splice( this.toFormArray(this.validateForm.get('filter.child_filters')).controls.findIndex(i=>i === item),1)

  }

  getFormValues() {
    return validateForm(this.validateForm).pipe(mergeMap(valid => valid ? of(true) : throwError('填写有误')))
      .pipe(map(() => {
        const values = this.validateForm.getRawValue();
        let temArr = []
        for (const item of values.filter.child_filters) {
          temArr.push(item.child_filters[0].dim.source_name)
        }
        let tableInfo = {}
        this.metaService.getTableInfo(this.tsr.currentApp.factTableId).subscribe(table=>{
           tableInfo = {id:table.id,name:table.table_name,alias:table.alias,type:table.type}
        })

        let labelId = values.labelId.map(item=>item.labelId)
        return {
          ...values,
          labelId,
          eventName:temArr,
          table:tableInfo
        }
      }))
  }

  getLabelList() {
    this.tsr.getBusinessLabels().subscribe(res => {
      this.labelList = res
    })
  }

  saveTag(v) {
    this.validateForm.patchValue({labelId: v.checkList})
  }
  deleteTag(v) {
    const index  = this.validateForm.value.labelId.findIndex(x => x.lableId === v.labelId)
    this.validateForm.value.labelId.splice(index, 1)
    this.validateForm.patchValue({labelId: [...this.validateForm.value.labelId]})
  }

  // createTag() {
  //   const modal = this.modal.create({
  //     nzTitle: '新建标签',
  //     nzContent: BusinessTagModalComponent,
  //     nzWidth: 500,
  //     nzMaskClosable: false,
  //     nzOkLoading: false,
  //     nzFooter: [
  //       {
  //         label: '取消',
  //         onClick() {
  //           modal.close();
  //         }
  //       },
  //       {
  //         label: '确认',
  //         type: 'primary',
  //         onClick: (instance: BusinessTagModalComponent) => {
  //           modal.updateConfig({nzOkLoading: true})
  //           if (!instance.tagForm.value.labelName) {
  //             this.messageService.error('请输入标签名称')
  //             return
  //           }
  //           this.tsr.createOrUpdateLabel(instance.tagForm.value).subscribe(
  //             v => {
  //               this.tsr.getBusinessLabels(true).subscribe(value => {
  //                 this.messageService.success('标签创建成功')
  //                 this.labelList = value
  //                 modal.close();
  //               })
  //             },
  //             error => {
  //               console.log(error);
  //             }
  //           )
  //         }
  //       }
  //     ]
  //   })
  // }

}
