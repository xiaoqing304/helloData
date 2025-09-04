import { THIS_EXPR } from '@angular/compiler/src/output/output_ast';
import {Output, EventEmitter, Component, OnInit, Input, OnChanges, SimpleChanges, ChangeDetectorRef} from '@angular/core';
import { FormBuilder, FormGroup, Validators } from '@angular/forms';
import { NzDrawerService, NzMessageService, NzModalService, NzTreeHigherOrderServiceToken } from 'ng-zorro-antd';
import { TrackServerReqService } from 'src/app/core/services/track-server-req.service';
import { ColumnCfg } from 'src/app/shared/common-table/common-table.component';
import { EventInfo, CorrelationSelect, CorrelationItem, VariableInfo, EnumInfo, EventFrom } from "../../../../interface/track-meta";
import { VariableFormComponent } from '../variable-form/variable-form.component';
import {RelationDescComponent} from '../relation-desc/relation-desc.component';
import { diffArray, getValueFromJSON } from '../../common-utils';
@Component({
  selector: 'app-correlation-list',
  templateUrl: './correlation-list.component.html',
  styleUrls: ['./correlation-list.component.less']
})

export class CorrelationListComponent implements OnInit, OnChanges {
  mergeColumns = ['identification','name','remark','updateTime']
  constructor(
    private modal: NzModalService,
    private tsr: TrackServerReqService,
    private nzMessageService: NzMessageService,
    private cd: ChangeDetectorRef,
    private drawer :NzDrawerService,
    private fb:FormBuilder,
  ) { }

  showList = [
    {
      key: 'identification',
      name: '标识'
    },
    {
      key: 'name',
      name: '名称'
    },
     {
      key: 'remark',
      name: '描述'
    }
  ];
  keyWord = '';
  tableData = []
  enumModal = false
  formGroup:FormGroup 
  variableId :number;
  eIndex :number;
  enumObj = {}
  enumList = []
  listData = []
  @Input() eventName:string = '';
  @Input() pageType:string;
  @Input() set listOfData(v:any[]){
      this.fixValue(v)
  }
  get listOfData(){
    return this.listData
  }
  @Output() statusChange = new EventEmitter<{show: boolean}>()
  @Input() allSelect: CorrelationSelect[] = [];
  @Input() isSource  = true
  baseAllSelect = [];
  allLabelConfig = {};
  currentSelected = -1;
  variableInfo: VariableInfo = {
    variableLevel: 'eventLevel',
    variableDesc: '',
    variableName: '',
    variableType: '',
    variableRemark: '',
    variableStatus: 'online',
  };
  addBtnShow : boolean = true
  checkedItems = []
  defaultShowKey = ['enumValue', 'enumDesc']
  currentChecked = []
  columns: ColumnCfg[] = [
    {key: 'enumValue', name: '枚举值'},
    {key: 'enumDesc', name: '描述'},
  ]
  ngOnInit(): void {
    this.setList(this.listData)
    this.formGroupInit()
    for (const item of this.listData) {
      this.enumObj[item.id] = {
        enumList:[],
        checkedItems : []
      }
    }
   if (this.pageType === 'eventType') {
    this.tableData = this.formatTableData(this.listData)
   }  
  }

  get isDiff(){
    return location.href.includes('user-track-version') || location.href.includes('track-validate')
  }

  get projectId(){
    return this.tsr.currentApp.projectId
  }

  ngOnChanges(changes: SimpleChanges) {
    if (changes.hasOwnProperty('allSelect') || changes.hasOwnProperty('listOfData')) {
      this.setList(this.listData)
      this.tableData = this.formatTableData(this.listData)
    }
  }

  formGroupInit(){
    this.formGroup = this.fb.group({
      enumValue: ['', Validators.required],
      enumDesc: ['', Validators.required]
    })
  }

  fixValue(list){
    this.listData = list
  }

  formatTableData(datas){ 
    const tableData = [];
    if (datas.length > 0) {
      datas.forEach(item => {
        if (item.enums && item.enums.length > 0) {
          item.enums.forEach((subitem, index) => {
            let obj: {};
            obj = JSON.parse(JSON.stringify(item));
            obj['rowSpan'] = item.enums.length;
            obj['enumValue'] = subitem.enumValue;    
            obj['enumDesc'] = subitem.enumDesc
            obj['enumDiff'] = subitem.diff
            obj['enumId'] = subitem.enumId
            if (index !== 0) {
              obj['isShow'] = false;
            } else {
              obj['isShow'] = true;
            }
            tableData.push(obj);
          });
        }
        if (!item.enums || !item.enums.length) {
          let obj:Object
          obj = {
            ...item,
            enumDesc:'',
            enumId:'',
            enumValue:'',
            enums:[],
            isShow:true,
            rowSpan:1,
            enumDiff:false,
          }
          obj['relationDesc'] = item.relationDesc
          tableData.push(obj);
        }
      });
    }
    return tableData
  }


  rowSpanInEnums(list,value){
    return list.filter( i => i.enumDesc === value).length
  }

  clickLable(id) {
    console.log(this.allLabelConfig, id, 42)
    this.currentSelected = id || -1;
    if(!id) {
      this.allSelect = this.baseAllSelect.concat()
    } else {
      this.allSelect = this.allLabelConfig[id].event.concat()
    }
  }

  setList(list) {
    const tempList = list.map(item => item.id);
    const allLabelConfig = {};

      this.allSelect.forEach((item: any) => {
        if(this.pageType === 'eventVaiable' && item.label.length > 0) {
          item.label.forEach(labelItem => {
            if(allLabelConfig[labelItem.labelId]) {
              allLabelConfig[labelItem.labelId].event.push(item)
            } else {
              allLabelConfig[labelItem.labelId] = {
                event: [item],
                label: labelItem
              }
            }
          })
        }
        item.selected = tempList.includes(item.id)
      })


    this.allSelect = this.allSelect.concat();
    this.allLabelConfig = allLabelConfig;
    this.baseAllSelect = this.allSelect;
  }
  selectOption(id: number) {
        const selectedOption = this.allSelect.find(option => option.id === id);
        const selectedOptionIndex = this.allSelect.findIndex(option => option.id === id);
        if(selectedOption.selected) {
          this.delete(id)
        }  else {
          this.listData.push({
            id: id,
            name: selectedOption.name,
            remark: getValueFromJSON(selectedOption.remark,'eventRemark',selectedOption.remark),
            updateTime: selectedOption.updateTime,
            identification: selectedOption.identification,
            enums:[],
            relationDesc:''
          });
          for (const item of this.listData) {
            this.enumObj[item.id] = {
              enumList:[],
              checkedItems : []
            }
          }
          const selectData = this.formatTableData([{
              id: id,
              name: selectedOption.name,
              remark: selectedOption.remark,
              updateTime: selectedOption.updateTime,
              identification: selectedOption.identification,
              enums:[],
              relationDesc:''
            }]
          )
          this.tableData.push(...selectData);
          selectedOption.selected = true
        }
        this.tableData = this.tableData.concat()
        this.listData = this.listData.concat()
        this.statusChange.emit({show: false})
  }

  delete(id) {
    const listIndex = this.listData.findIndex(option => option.id === id);
    this.tableData = this.tableData.filter(option => option.id !== id);
    const selectedOption = this.allSelect.find(option => option.id === id);
    selectedOption.selected = false;
    this.listData.splice(listIndex, 1)
    this.listData = this.listData.concat()
    this.tableData = this.tableData.concat()
    this.statusChange.emit({show: false})
  }

  getRes() {
    let res:any[]
    res = this.pageType === 'eventVaiable' ? this.listData.map( i =>{
      return {
        eventId :i.id,
        relationDesc:i.relationDesc || ''
      }
    }) : this.listData.map(item => {
      return {
        variableId :item.id,
        relationDesc:item.relationDesc || '',
        enums:item.enums?.map(e => {
          return {
            projectId:this.projectId,
            variableId :item.id,
            eventId :item.eventId,
            enumValue:e.enumValue,
            enumDesc:e.enumDesc
          }
        }) || []
      }
    })
    return res
  }

  changeInput(v) {
    this.allSelect = this.baseAllSelect.filter(x => {
      if(x.identification?.includes(v) ||
        x.name?.includes(v) ||
        x.remark?.includes(v)
      ) {
        return x
      }
    })
    this.addBtnShow =  this.allSelect.length && v.length ? false : true
  }

  focuInput() {
    if(this.keyWord) {
      this.changeInput(this.keyWord)
    } else {
      this.allSelect = this.baseAllSelect.concat()
    }
  }


  submitFn(instance: VariableFormComponent, modal) {
    if(instance.form.valid) {
      this.tsr.updateVariable(instance.form.value).subscribe(
       v => {
         modal.destroy()
         this.tsr.getVariableList().subscribe(v => {
          const ids = this.allSelect.map(i => i.id)
          let addSelect = v.find(item => !ids.includes(item.variableId))
          this.allSelect.push({
            id: addSelect.variableId,
            name:addSelect.variableDesc,
            remark :addSelect.variableRemark,
            identification:addSelect.variableName,
            updateTime:addSelect.updateTime,
            selected:false
          })
          this.selectOption(addSelect.variableId)
          this.cd.detectChanges()
          this.nzMessageService.success('保存成功')
        })
       },
       err => {
         this.nzMessageService.error(err)
         return false
       },
      )
   } else {
     this.nzMessageService.error('格式有误')
     return false
   }
  }

  createEventVariable(){
    const modal = this.modal.create({
      nzTitle: '创建事件级变量',
      nzContent: VariableFormComponent,
      nzComponentParams: {
        eventInfo: this.variableInfo
      },
      nzOkLoading: false,
      nzFooter: [{
        label: '提交',
        type: 'primary',
        onClick: (instance) => this.submitFn(instance, modal)
      }],
    });
    const instance = modal.getContentComponent();
    instance.statusChange.subscribe(v => {
    })
  }


  enumModalShow(data,type:'create' | 'edit',index? :number){
    this.enumModal = true
    this.formGroupInit()
    this.variableId = data.id
    this.eIndex = -1

    if (type === 'edit') {
      this.eIndex = index
      this.formGroup.setValue({
        enumValue:data.enumValue,
        enumDesc:data.enumDesc
      })
    }

    this.tsr.getEnumsByVariableId(data.id).subscribe(value =>{
      this.enumList = value
      const checked = value.filter(e => {
        return data.enums.map(en => JSON.stringify({enumValue:en.enumValue,enumDesc:en.enumDesc})).includes(JSON.stringify({enumValue:e.enumValue,enumDesc:e.enumDesc}))
      })
      this.enumList = this.enumObj[this.variableId].enumList = this.enumObj[this.variableId].enumList.length >= value.length ? this.enumObj[this.variableId].enumList : value
      
      this.checkedItems = this.enumObj[this.variableId].checkedItems = this.enumObj[this.variableId].checkedItems.length >= checked.length ? this.enumObj[this.variableId].checkedItems : checked
      this.cd.detectChanges()
    })
  }

  createOrUpdateEnum(){
    const enumDesc = this.formGroup.get('enumDesc').value
    const enumValue = this.formGroup.get('enumValue').value
    const vIndex = this.listData.findIndex(item => item.id === this.variableId)
    if (this.eIndex >= 0 ) {
      this.listData[vIndex].enums[this.eIndex] = {
        ...this.listData[vIndex].enums[this.eIndex],
        enumValue,
        enumDesc
      }
      this.tableData = this.formatTableData(this.listData)
      this.nzMessageService.success('更新成功')
    }else{
      if (enumDesc && enumValue) {
        this.enumObj[this.variableId].enumList.push({enumDesc,enumValue})
        this.enumObj[this.variableId].checkedItems.push({enumDesc,enumValue})
        this.enumList = [...this.enumObj[this.variableId].enumList]
        this.checkedItems =  this.enumObj[this.variableId].checkedItems
      } 
      this.listData[vIndex].enums = this.checkedItems
      this.tableData = this.formatTableData(this.listData) 
      this.checkedItems = []
    }
    this.statusChange.emit({show: false})
    this.enumModal = false
  }

  deleteEnum(data){
    this.modal.confirm({
      nzTitle: '删除枚举值',
      nzContent: '确认删除该条枚举值吗？',
      nzOnOk: () => {
        const vIndex = this.listData.findIndex(item => item.id === data.id)
        const eIndex = this.listData[vIndex].enums.findIndex(e => e.enumValue === data.enumValue)
        this.listData[vIndex].enums.splice(eIndex,1)
        this.tableData = this.formatTableData(this.listData)
        this.nzMessageService.success('删除成功')
        this.statusChange.emit({show: false})
      }
    })
  }

  editRelationSubmit(modal,instance,index){
    const res = instance.getRelationDesc()
    this.tableData[index].relationDesc = res
    let i = this.listData.findIndex(ii => ii.id === this.tableData[index].id)
    this.listData[i].relationDesc = res
    modal.destroy()
    this.statusChange.emit({show: false})
  }

  editRelation(data,index){
    const modal = this.modal.create({
      nzTitle: '修改绑定关系描述',
      nzContent: RelationDescComponent,
      nzComponentParams: {
        relationDesc : data
      },
      nzOkLoading: false,
      nzKeyboard: true, // 启用键盘事件
      nzFooter: [{
        label: '提交',
        type: 'primary',
        onClick: (instance) => {
          this.editRelationSubmit(modal,instance,index)
        }
      }],
    });
    modal.afterOpen.subscribe(() => {
      const instance = modal.getContentComponent();
      instance.keyupEnter.subscribe(value => {
        this.editRelationSubmit(modal,instance,index)
      })
    })
  }
  enumModalCancel(){
    this.enumModal = false
    this.enumList = [];
    this.checkedItems = []
  }
}

function removeDuplicates(arr) {
  return arr.filter((value, index, self) =>
      index === self.findIndex((t) => (
          t.enumValue === value.enumValue
      ))
  );
}

