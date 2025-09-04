import {Component, OnInit, ViewChild} from '@angular/core';
import {ColumnCfg} from "../../../shared/common-table/common-table.component";
import {CalculationInfo, EventFrom, EventStatus, ITrackEvent} from "../../../interface/track-meta";
import {BehaviorSubject} from "rxjs";
import {Router} from "@angular/router";
import {TrackServerReqService} from "../../../core/services/track-server-req.service";
import {NzMessageService, NzModalService} from "ng-zorro-antd";
import {CalculationModalComponent} from './calculation-modal/calculation-modal.component';
import {MetricService} from "../../../core/services/metric.service";
import {dateMoment} from "../../../shared/tt-chart/chart/utils";

@Component({
  selector: 'app-calculation-index',
  templateUrl: './calculation-index.component.html',
  styleUrls: ['./calculation-index.component.less']
})
export class CalculationIndexComponent implements OnInit {
  @ViewChild('calculationInfo') calculationInfo;
  businessList = new BehaviorSubject<{ value: string | number, text: string }[]>([])
  defaultShowKey = []
  loading = false;
  list: CalculationInfo[] = [];
  detail = {
    type: 'string',
    name: '',
    desc: '',
    label: []
  };
  columns: ColumnCfg[] = [
    {
      key: 'name', name: '名称', width: '150px', filter: 'fuzzy', ellipsis: true,
      filterWidth: '260px',
      filterFn: (value, data) =>
        String(data.name + '$$' + data.desc).toLowerCase().includes(value?.trim().toLowerCase())
    },
    {key: 'desc', name: '描述'},
    {key: 'creator', name: '创建人', width: '120px', useTableFilter: true, filter: 'select'},
    {
      key: 'create_time',
      name: '创建时间',
      width: '168px',
      sort: 'date',
      format: v => dateMoment(v).format('YYYY-MM-DD HH:mm:ss')
    },
    {
      key: 'update_time',
      name: '更新时间',
      width: '168px',
      sort: 'date',
      format: v => dateMoment(v).format('YYYY-MM-DD HH:mm:ss')
    },
    {
      key: 'label', name: '业务', width: '200px',
      useTableFilter: true,
      filterFn: (value: number[], data: ITrackEvent) => data.label.some(label => value.includes(label.labelId)),
      filter: this.businessList.asObservable()
    },
    {key: 'action', name: '操作', width: '100px', fixed: true, disabledChangeVisible: true},
  ]

  constructor(
    private router: Router,
    private tsr: TrackServerReqService,
    private metricService: MetricService,
    private nzModalService: NzModalService,
    private nzMessageService: NzMessageService,
  ) {
    tsr.appChange.subscribe(v => {
      console.log(50)
      this.getList();
      this.getBusinessList()
    })
  }

  ngOnInit(): void {
  }

  getBusinessList() {
    this.tsr.getBusinessLabels().subscribe(labels => {
      this.businessList.next(labels.map(i => ({value: i.labelId, text: i.labelName})));
    })
  }

  getList() {
    this.loading = true;
    this.metricService.getMetricListV2().subscribe(v => {
      this.list = v;
      this.loading = false;
    }, error => {
      this.loading = false;
    })
  }

  // 创建
  createCalculation(id?: number,title?:string,isCopy?:boolean) {
    const modal = this.nzModalService.create({
      nzTitle: title || '创建计算指标',
      nzWidth: 1200,
      nzContent: CalculationModalComponent,
      nzComponentParams: {id,isCopy},
      nzOkLoading: false,
      nzOnOk: (instance: CalculationModalComponent) => {
        instance.submit().subscribe(v => {
          if (!v) {
            this.nzMessageService.error('请填写正确')
            return;
          }

          const copyValue ={ ...v,metrics:v.metrics.filter(m =>{
             delete m.id
             return m
          })}
          modal.updateConfig({nzOkLoading: true});
          (id ? (isCopy ? this.metricService.createMetricV2(copyValue): this.metricService.updateMetricV2(v)) : this.metricService.createMetricV2(v))
            .subscribe((res) => {
              this.nzMessageService.success('成功')
              this.getList();
              modal.close();
            }, err => {
              modal.updateConfig({nzOkLoading: false});
            })
        })

        return false
      }
    });
  }
  //
  // // 创建事件分析
  // goAnalysis(items: ITrackEvent[]) {
  //   const events = encodeURIComponent(JSON.stringify(items.map(i => i.eventName)));
  //   console.log(events);
  //   this.router.navigate([`/explore-analytics/event/${this.tsr.appId}`],
  //     {queryParams: {events}})
  // }

  // 删除
  delete(item: CalculationInfo) {
    this.nzModalService.confirm({
      nzTitle: '删除计算指标',
      nzContent: '您正在进行删除操作，删除后和当前指标相关的单图、留存和漏斗都会受到影响，被删除的指标将不能再用于分析，是否确定删除？',
      nzOnOk: () => {
        this.metricService.deleteMetricV2(item.id).subscribe(v => {
          this.nzMessageService.success('成功');
          this.getList();
        })
      }
    })
  }

}
