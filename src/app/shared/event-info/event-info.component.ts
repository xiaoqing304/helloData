import {Component, Input, OnDestroy, OnInit, SimpleChanges} from '@angular/core';
// import {SearchOption, TTOption} from "../interface";
import {TrackServerReqService} from 'src/app/core/services/track-server-req.service';
import {FieldCategory, TableField} from "../../interface/base";
import {defaultConfig, ectraConfig} from "../../routes/meta/common-utils";
import {ValueFormatter} from "../../interface/track-meta";
import {isCustomFormatter} from "../value-format-config/fomatter";
import {FormModalService} from "../form-modal/form-modal.service";
import {getDimensionType} from "../utils/dictionary";
import {Subscription} from "rxjs";
import { CommonService } from 'src/app/core/services/common.service';
import { tap } from 'rxjs/operators';

@Component({
  selector: 'app-event-info',
  templateUrl: './event-info.component.html',
  styleUrls: ['./event-info.component.less']
})
export class EventInfoComponent implements OnInit, OnDestroy {
  @Input() hoverInfo: string = '';
  @Input() hoverAll: any = {};
  @Input() detailType: FieldCategory = -1;
  cacheData = {};
  showInfo: any = {};
  empty: boolean = false;

  allEventVar = []; //所有事件

  defaultList = [
    {name: '名称', key: 'alias', type: 'text'},
    {name: '英文', key: 'source_name', type: 'text'},
    {name: '类型', key: 'data_type', type: 'text'},
    {name: '描述', key: 'description', type: 'text'},
  ];
  showList = []; //展示哪些内容
  extraShowList = []; // 附加展示
  FieldCategory = FieldCategory;
  projectId: number;
  subs: Subscription;

  constructor(
    private tsr: TrackServerReqService,
    private formModalService: FormModalService,
    private commonService :CommonService
  ) {
    this.subs = tsr.appChange.subscribe(v => {
      this.projectId = v;
    })

  }

  get tableId(){
    return this.tsr.currentApp.factTableId
  }

  emptyParams() {
    this.allEventVar = []; //所有事件
  }

  ngOnChanges(changes: SimpleChanges) {
    this.showList = defaultConfig[this.detailType] || this.defaultList; //默认展示这些
    this.extraShowList = ectraConfig[this.detailType] || [];

    if (changes.hasOwnProperty('hoverInfo')) {
      const flag = this.projectId + changes.hoverInfo.currentValue + this.detailType;
      if (this.cacheData.hasOwnProperty(flag)) {
        this.setInfo(this.cacheData[flag])
      } else {
        const flag = this.projectId + this.hoverInfo + this.detailType;
        switch (this.hoverAll?.category_type) {
          case FieldCategory.TrackEvent:
          case FieldCategory.CircleEvent:
            !this.isEmpty(flag) && this.getEventDetailByName(flag)
            break;
          case FieldCategory.EventVar:
            !this.isEmpty(flag) && this.getEventVar(flag)
            break;
          default:
            this.getParams()
        }
      }
    }
  }

  ngOnInit(): void {
  }
  ngOnDestroy() {
    this.subs.unsubscribe();
  }

  getParams() {
    this.showList.forEach(item => {
      this.showInfo[item.key] = this.hoverAll[item.key] || '';
    })
    this.empty = false
  }

  isEmpty(flag: string) {
    return this.empty = !this.hoverInfo || this.cacheData[flag];
  }
// 获取变量
  getEventVar(flag) {
    if (this.allEventVar[this.projectId]) {
      this.setEventVar(this.allEventVar[this.projectId], flag, 'variableRemark')
      return
    }

    this.tsr.getVariableList().subscribe(v => {
      this.allEventVar[this.projectId] = v;
      this.setEventVar(v, flag, 'variableRemark')
      return
    })
  }


  setEventVar(list, flag, key) {
    const res = list.find(x => x[key] === this.hoverInfo);
    if (!res) {
      this.showList = this.defaultList;
      this.getParams();
      return
    }

    this.cacheData[flag] = res;
    this.setInfo(this.cacheData[flag])
  }


// 获取事件
  getEventDetailByName(flag) {
    this.tsr.getTrackEvent({
      projectId: this.projectId,
      eventName: this.hoverInfo
    }).subscribe((list) => {
      const res = list.eventInfoList.find(x => x.eventName === this.hoverInfo);
      if (!res) {
        this.showList = this.defaultList;
        this.getParams();
        return
      }
      this.cacheData[flag] = res;
      this.setInfo(res)
    })
  }

  setInfo(res) {
    this.empty = Object.keys(res).length > 0 ? false : true

    const currentRes = res || {};

    this.showList.forEach(item => {
      if (item.key === 'imgUrl') {
        this.showInfo.imgUrl = currentRes[item.key] ? currentRes[item.key].split(',') : []
      } else {
        this.showInfo[item.key] = currentRes[item.key] || '';
      }
    })

    this.extraShowList.forEach(item => {
      if (item.key === 'variable') {
        this.showInfo.variable = currentRes.variable.map(item => {
          return {
            identification: item.variableName,
            name: item.variableDesc,
            remark: item.variableRemark,
            updateTime: item.updateTime
          }
        })
      } else if (item.key === 'event') {
        this.showInfo.event = currentRes.eventRef.map(item => {
          return {
            identification: item.eventName,
            name: item.eventDesc,
            remark: item.eventRemark,
            updateTime: item.updateTime
          }
        })
      }
    })


  }

  showDefine() {
   if (this.hoverAll.field_type !== 'derived_column') {
    switch (getDimensionType(this.hoverAll.field_type)) {
      case "funnel":
        this.formModalService.showFunnelModal('Edit', this.hoverAll.id).subscribe();
        break;
      case "predefine_filter":
        this.formModalService.showFilterModal(this.hoverAll).subscribe();
        break;
      case "crowd":
        this.formModalService.showCrowdModal(this.hoverAll).subscribe();
        break;
      case "compound":
        this.formModalService.showCompoundModal(this.hoverAll.id).subscribe()
        break;
      case "measure":
      case "metric":
        this.formModalService.showMetricModal('Edit', {
          id: this.hoverAll.id,
          isCompound: this.hoverAll.field_type === 'composite_metric'
        }).subscribe();
        break;
    }
   } else {
      this.formModalService.showTableFieldModal(this.tableId, this.hoverAll).subscribe()
   }
  }
  renderFormat() {
    try {
      const type = JSON.parse(this.hoverAll.ext_info).format as ValueFormatter
      switch (type) {
        case 'number':
          return '数值'
        case 'rate':
          return '百分比'
        default:
          return isCustomFormatter(type) ? `表达式：${type.expression}; 单位：${type.unit}` : '数值'
      }
    } catch (e) {
      return '数值'
    }
  }
}
