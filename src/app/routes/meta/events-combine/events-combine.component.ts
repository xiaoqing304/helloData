import { Component, OnInit } from '@angular/core';
import {ColumnCfg} from 'src/app/shared/common-table/common-table.component';
import {EventsCombineDetailInfo, EventsCombineInfo} from '../../../interface/track-meta';
import {TrackServerReqService} from 'src/app/core/services/track-server-req.service';
import { NzMessageService, NzModalService } from 'ng-zorro-antd';
import { mergeMap, tap } from 'rxjs/operators';
import { EventsCombineFormComponent } from './events-combine-form/events-combine-form.component';
import { EventFormComponent } from '../event-form/event-form.component';
import { BehaviorSubject } from 'rxjs';
@Component({
  selector: 'app-events-combine',
  templateUrl: './events-combine.component.html',
  styleUrls: ['./events-combine.component.less']
})
export class EventsCombineComponent implements OnInit {
  loading:boolean = false
  eventCombine:EventsCombineInfo = {}
  eventsCombineList:EventsCombineInfo[] = []
  businessList = new BehaviorSubject<{ value: string | number, text: string }[]>([])
  defaultShowKey = ['name','table','creator','create_time','update_time', 'label', 'action']
  columns :ColumnCfg[] = [{
    key: 'name',
    name: '名称',
    filter: 'fuzzy',
    ellipsis: true,
    filterWidth: '260px',
    width: '180px',
    fixed: true,
    filterFn: (value, data) =>
      String(data.alias
        + '$$' + data.description
      ).toLowerCase().includes(value?.trim().toLowerCase())
  },
  {key:'description',name:'描述', width: '300px'},
  {key:'table',name:'数据源'},
  {key: 'creator', name: '创建人', useTableFilter: true, filter: 'select',width: '120px',},
  {key: 'create_time', name: '创建时间',sort:'date'},
  {key: 'update_time', name: '最后更新时间',sort:'date'},
  {
    key: 'label', name: '业务标签', width: '120px',
    useTableFilter: true,
    filterFn: (value: number[], data: EventsCombineInfo) => data.label.some(label => value.includes(label.labelId)),
    filter: this.businessList.asObservable()
  },
  {key: 'action', name: '操作', width: '100px', fixed: true, disabledChangeVisible: true},
]

  constructor(
    private tsr :TrackServerReqService,
    private modal: NzModalService,
    private nzMessageService :NzMessageService
  ) {
    tsr.appChange.subscribe(v => {
      this.getEventsCombineList()
      this.getBusinessList()
    })
   }

  ngOnInit(): void {
    this.getEventsCombineList()
  }

  getEventsCombineList(){
    this.loading = true
    this.tsr.getEventsCombine().subscribe(v=>{
      console.log(v);

      this.eventsCombineList = v
      this.loading = false
    },
    e=>{
      console.log(e);
    }
    )
  }

  getBusinessList() {
    this.tsr.getBusinessLabels(true).subscribe(labels => {
      this.businessList.next(labels.map(i => ({value: i.labelId, text: i.labelName})));
    })
  }

  isOwner = (item: EventsCombineInfo) => {
    return item.creator === this.tsr.ageisUserInfo.name;
  }



  deleteLabel(data, item) {
    this.tsr.changeCombineEventsBusiness([data.id], [], [item.labelId]).subscribe(
      res => {
        data.label.splice(data.label.findIndex(i => i.labelId === item.labelId), 1)
        this.nzMessageService.success('操作成功')
      },
      error => {
        console.log(error);
      }
    )
  }


  deleteFn(item: EventsCombineInfo) {
    this.modal.confirm({
      nzTitle: '删除事件',
      nzContent: '删除事件之后，事件会从报表界面消失，有该事件保存的历史数据也会消失，确认删除吗？',
      nzOnOk: () => {
        this.tsr.deleteEventCombine(item.id.toString())
          .subscribe(v => {
            this.getEventsCombineList()
          })
      }
    })
  }


  createEventCombine(){
    const modal = this.modal.create({
      nzTitle: '创建合并事件',
      nzContent: EventsCombineFormComponent,
      nzComponentParams: {},
      nzOkLoading: false,
      nzWidth:1400,
      nzOnOk: (instance: EventsCombineFormComponent) => {
        modal.updateConfig({nzOkLoading: true})
        instance.getFormValues()
          .pipe(mergeMap(params => this.tsr.createOrUpdateEventsCombine(params)
            .pipe(tap(_ => {return _}, err => err?.toString() && this.nzMessageService.error(err.toString()))))
          ).subscribe(params => {
            modal.updateConfig({nzOkLoading: false})
            this.nzMessageService.success('保存成功')
            this.getEventsCombineList();
            modal.close()
        }, error => {
          console.error(error)
          modal.updateConfig({nzOkLoading: false})
        })
        return false
      }
    });
  }

  editFn(data:EventsCombineInfo){
    let newValue:any= {}
    this.tsr.getEventsCombineDetail(data.id.toString()).subscribe(v=>{
    newValue = v
      console.log(newValue);

      const modal = this.modal.create({
        nzTitle: '编辑合并事件',
        nzContent: EventsCombineFormComponent,
        nzComponentParams: {detailInfo: newValue as EventsCombineDetailInfo},
        nzOkLoading: false,
        nzWidth:1400,
        nzOnOk: (instance: EventsCombineFormComponent) => {
          modal.updateConfig({nzOkLoading: true})
          console.log(instance.detailInfo);

          instance.getFormValues()
            .pipe(mergeMap(params => this.tsr.createOrUpdateEventsCombine({...params,id:newValue.id})
              .pipe(tap(_ => _, err => err?.toString() && this.nzMessageService.error(err.toString()))))
            ).subscribe(params => {
              modal.updateConfig({nzOkLoading: false})
              this.nzMessageService.success('保存成功')
              this.getEventsCombineList();
              modal.close()
          }, error => {
            console.error(error);
            
            modal.updateConfig({nzOkLoading: false})
          })
          return false
        }
      });
    })



  }

}
