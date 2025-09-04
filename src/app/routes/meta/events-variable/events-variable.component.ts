import { Component, OnInit } from '@angular/core';
import {TrackServerReqService} from "../../../core/services/track-server-req.service";
import {CorrelationItem, VariableUpdateInfo,EventFrom,  VariableInfo, VariableListItem} from "../../../interface/track-meta";
import {ColumnCfg} from "../../../shared/common-table/common-table.component";
import {NzMessageService, NzModalService, NzDrawerService} from "ng-zorro-antd";
import {VariableFormComponent} from "./variable-form/variable-form.component";
import {CommonDrawComponent} from "./common-draw/common-draw.component";
import {VariableDrawComponent} from "./variable-draw/variable-draw.component";
import { ConsoleSqlOutline } from '@ant-design/icons-angular/icons';
import { ColumnSelectComponent } from 'src/app/shared/form-modal/modals/database-form/column-select/column-select.component';
import { getValueFromJSON } from '../common-utils';
@Component({
  selector: 'app-events-variable',
  templateUrl: './events-variable.component.html',
  styleUrls: ['./events-variable.component.less']
})

export class EventsVariableComponent implements OnInit  {
  currentEvStr: string = '';
  list: VariableInfo[] = [];
  downList: VariableInfo[] = [];
  baseList: VariableInfo[] = [];
  keyword: string = '';
  eventInfo: VariableInfo = {
    variableLevel: 'eventLevel',
    variableDesc: '',
    variableName: '',
    variableType: '',
    variableRemark: '',
    variableStatus: 'online',
  };
  showSave: boolean;
  loading = false;
  defaultShowKey = ['variableName','variableDesc', 'variableRemark','eventRef','variableStatus','action','variableType'];
  checkedItems: VariableInfo[] = [];
  columns: ColumnCfg[] = [
    {key: 'variableDesc', name: '名称', ellipsis: true, filterWidth: '260px',
     },
    {key: 'variableName', name: '标记', },
    {key: 'variableRemark', name: '描述'},
    {key: 'variableType', name: '类型',  width: '120px',useTableFilter: true, filter: 'select'},
    {key: 'createName', name: '创建人', width: '120px', useTableFilter: true, filter: 'select'},
    {key: 'updateTime', name: '更新时间', width: '110px'},
    {key: 'eventRef', name: '关联事件', width: '100px'},
    {key: 'variableStatus', name: '状态', width: '100px', useTableFilter: true, filter: 'select'},
    {key: 'action', name: '操作', width: '100px',  fixed: true, disabledChangeVisible: true},
  ]
  allSelect = [];
  eventRef = [];
  searchFg = true;
  constructor(
    private tsr: TrackServerReqService,
    private modal: NzModalService,
    private draw: NzDrawerService,
    private nzMessageService: NzMessageService
  ) {
    tsr.appChange.subscribe(v => {
      this.getList();
      this.getAllSelect();
      // console.log(tsr.currentApp.projectId)

      // this.changeUrl();
      // this.autoTrackService.startPolling();
    })
  }

  get isSnail(){
    return this.tsr.currentApp.projectScheme === 'snail'
  }

  ngOnInit(): void {
    // this.getList();
    // this.getAllSelect();
  }

  getAllSelect() {
    this.tsr.getTrackEvent({eventFrom: [EventFrom.Custom]}).subscribe(v => {
      this.allSelect = v.eventInfoList.map((item: CorrelationItem | any) => {
        return {
          id: item.eventId,
          name:  item.eventDesc, // 名称 中文
          remark:  item.eventRemark,
          updateTime:  item.updateTime,
          identification:  item.eventName, //标识 英文
          label: item.label
        }
      })
    })
  }
  getList() {
    this.loading = true;
    this.tsr.getVariableList().subscribe(v => {
      this.baseList = v;
      this.list = v.filter(x => x.variableDesc.indexOf(this.keyword) !== -1);
      // this.getDownList(this.list)
      this.loading = false;
    }, e => this.loading = false)
  }
  changeKeyword() {
    console.log(this.keyword)
  }
  delete(item: VariableUpdateInfo | VariableUpdateInfo[]) {
    console.log(item)
    this.modal.confirm({
      nzTitle: '删除事件',
      nzContent: '删除 变量 之后，这个变量会从报表界面消失，由该变量保存的历史数据也会消失。确认删除么？',
      nzOnOk: () => {
        this.tsr.deleteVariable(Array.isArray(item) ? item.map(i => i.variableId) : [item.variableId])
          .subscribe(v => this.getList())
      }
    })
  }
  getDownList(list) {
      this.downList = list.reduce((base, item) => {

        const eventStr = item.eventRef.map(item => {
          return `名称：${item.eventName}(${item.eventName})描述：${item.eventDesc}`
        })
        base.push({
          ...item,
          eventRef: eventStr
        })
        return base
      }, [])

  }
  setEventRef(item) {
    this.eventRef = item.eventRef ? item.eventRef.map((item: CorrelationItem | any) => {
      return {
        id: item.eventId,
        name:  item.eventDesc,
        remark:  getValueFromJSON(item.eventRemark,'eventRemark',item.eventRemark),
        updateTime:  item.updateTime,
        identification:  item.eventName
      }
     }) : [];
     return this.eventRef
  }

  showDraw(item: VariableListItem) {
    console.log(item)
    const draw = this.draw.create({
      nzTitle: '详情',
      nzContent: VariableDrawComponent,
      nzContentParams: {
        eventInfo: item,
        showSave: this.showSave,
        allSelect: this.allSelect, //下拉
        listOfData:  this.setEventRef(item),  //关联列表
        pageType: 'eventVaiable'
      },
      nzWidth: 700,
      nzClosable: true,
      nzHeight: "calc(100% - 55px)"
    });

    draw.afterOpen.subscribe(() => {
      const instance1 = draw.getContentComponent();
      instance1.clickSave.subscribe(v => {
        this.saveEvent(v, instance1)
        draw.close()
      })

      instance1.clickCancel.subscribe(v => {
        instance1.listOfData = this.setEventRef(item)
      })
    });

  }

  clickInut(ev) {
    this.currentEvStr = JSON.stringify(ev);
  }

  saveEvent(item, instance) {
    if(JSON.stringify(item) === this.currentEvStr) {
      return
    }
    let params:VariableUpdateInfo | any = Object.keys(this.eventInfo).reduce((base, key) => {
      base[key] = item[key]
      return base
    }, {})

    this.tsr.updateVariable({
      ...params,
      variableId: item.variableId,
      eventId: item._refId || item.eventRef.map(x=> x.eventId)
    }).subscribe(
      v => {
        this.nzMessageService.success('更新成功')
        if(instance) {
          this.getList()
          instance.showSave = false;
          instance.eventInfo = item;
        }
      },
      err => {
        return false;
      },
     )

  }
  searchKey(target, keyword) {
    let flag = 0;
    ['variableDesc','variableName','variableRemark'].forEach(key => {
      if(target[key] && target[key].indexOf(keyword) !== -1) {
        flag = 1;
      }
    })
    return flag
  }


  searchFn() {
    this.list = this.baseList.filter(x => this.searchKey(x, this.keyword));
  }

  submitFn(instance: VariableFormComponent, modal) {
    if(instance.form.valid) {
      this.tsr.getVariableList().subscribe(value => {
        const variableDescs = value.map(item => ({variableDesc:item.variableDesc,}))
        const variableNames = value.map(item => ({variableName:item.variableName}))
        const variableN = {variableName:instance.form.get('variableName').value}
        const variableD = {variableDesc:instance.form.get('variableDesc').value}
        const isCommon = variableDescs.find(i => JSON.stringify(i) === JSON.stringify(variableD)) || variableNames.find(i => JSON.stringify(i) === JSON.stringify(variableN))
        if (isCommon) {
          this.nzMessageService.error('有相同事件变量，请重新填写避免重复')
          return
        }

        this.tsr.updateVariable(instance.form.value).subscribe(
          v => {
            this.nzMessageService.success('保存成功')
            modal.destroy()
            this.getList();
          },
          err => {
            this.nzMessageService.error(err)
            return false
          },
         ) 
      }, e => this.loading = false)
      
    } else {
     this.nzMessageService.error('格式有误')
     return false
   }
  }
   createVariable() {
      const modal = this.modal.create({
        nzTitle: '创建事件级变量',
        nzContent: VariableFormComponent,
        nzComponentParams: {
          eventInfo: this.eventInfo
        },
        nzOkLoading: false,
        nzFooter: [{
          label: '提交',
          type: 'primary',
          onClick: (instance) => this.submitFn(instance, modal)
        }],
        // nzOnOk: (instance: VariableFormComponent) => {
        //   modal.updateConfig({nzOkLoading: true});
        //   if(instance.form.valid) {
        //      this.tsr.createVariable(instance.form.value).subscribe(
        //       v => {
        //         this.nzMessageService.success('保存成功')
        //         this.getList();
        //       },
        //       err => {
        //         modal.updateConfig({nzOkLoading: false});
        //         this.nzMessageService.error(err)
        //         return false
        //       },
        //      )
        //   } else {
        //     this.nzMessageService.error('格式有误')
        //     modal.updateConfig({nzOkLoading: false});
        //     return false
        //   }
        // }
      });


      const instance = modal.getContentComponent();
      modal.afterOpen.subscribe(() => console.log('[afterOpen] emitted!'));
      modal.afterClose.subscribe(result => console.log('[afterClose] The result is:', result));

      instance.statusChange.subscribe(v => {
      })
  }


}
