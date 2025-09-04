import {Component, Input, OnDestroy, OnInit} from '@angular/core';
import {CrowdService} from "../../../../core/services/crowd.service";
import {Subscription} from "rxjs";
import {mergeMap} from "rxjs/operators";
import {chartPolling} from "../../../../shared/utils/polling";
import {ExploreService} from "../../../../core/services/explore.service";
import {ChartService} from "../../../../core/services/chart.service";
import {formatNumber} from "../../../../shared/utils/unit";
import {getUuid} from "../../../../shared/utils/generator";
import {FormModalService} from "../../../../shared/form-modal/form-modal.service";
import {defaultFormStruct} from "../../../../shared/utils/preprocess";
import {deepCopy} from "@delon/util";
import {ViewStyle} from "../../../../interface/base";

const formStruct = deepCopy({...defaultFormStruct, view: ViewStyle.table})

@Component({
  selector: 'app-crowd-base-info',
  templateUrl: './crowd-base-info.component.html',
  styleUrls: ['./crowd-base-info.component.less']
})
export class CrowdBaseInfoComponent implements OnInit, OnDestroy {

  crowdParam;
  @Input() set params(v) {
    if (v !== this.crowdParam) {
      this.crowdParam = v;
      if (!v) {
        this.loading = false;
        this.sub.unsubscribe();
        return;
      }
      this.fetchCrowdInfo();
      this.fetchData();
    }
  }
  sub: Subscription;
  loading: boolean = false;
  response: {crowdNum: number, totalNum: number, vsNumber: number, rate: number, vsRate: number};
  crowdName: string;
  vsName: string;

  constructor(
    private crowdService: CrowdService,
    private exploreService: ExploreService,
    private chartService: ChartService,
    private formModalService: FormModalService
  ) { }

  ngOnInit(): void {
  }
  ngOnDestroy() {
    this.sub?.unsubscribe();
  }

  get showCrowdInfo() {
    return this.crowdParam && this.response?.crowdNum >= 0
  }

  get showVSInfo() {
    return this.crowdParam && this.response?.vsNumber >= 0
  }

  fetchData() {
    this.sub?.unsubscribe();
    this.loading = true;
    const param = {...this.crowdParam, client_qid: getUuid()};
    delete param.group_by;
    formStruct.client_qid = param.client_qid;
    this.sub = this.exploreService.queryChart2(formStruct, false,
      (p, k) => this.crowdService.getCrowdInfo(param, k)
    ).subscribe(v => {
        if (!v || v.status === 'error') {
          this.loading = false;
        } else if (v.status === 'success') {
          console.log(formStruct, v, 76)
          const dataSource = this.chartService.createChartDataSource(formStruct, v);
          const crowdNum = dataSource?.data.find(i => i.measure === 'basic_crowd_size')?.value;
          const totalNum = dataSource?.data.find(i => i.measure === 'all')?.value;
          const vsNumber = dataSource?.data.find(i => i.measure === 'compare_crowd_size')?.value;
          const rate = crowdNum / totalNum * 100;
          const vsRate = vsNumber / totalNum * 100;
          this.response = { crowdNum, totalNum, vsNumber, rate, vsRate};
          this.loading = false;
        }
    }, err => this.loading = false);
  }

  fetchCrowdInfo() {
    this.crowdService.getCrowdListCache().subscribe(v => {
      this.crowdName = v.find(i => i.id ===  this.crowdParam.crowd_id)?.name || '';
      this.vsName = v.find(i => i.id ===  this.crowdParam.vs_crowd_id)?.name || '';
    })
  }

  numberFormat(v) {
    return formatNumber(v)
  }

  showCrowd(id) {
    if (id && id !== -1) {
      this.formModalService.showCrowdModal({id}).subscribe()
    }
  }
}
