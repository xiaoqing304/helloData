import { Component, OnInit, AfterViewInit } from '@angular/core';
import { NzTabComponent } from 'ng-zorro-antd';
import { MetricService } from 'src/app/core/services/metric.service';
import { CommonService } from 'src/app/core/services/common.service';
import {
  getUrlPrefix
} from 'src/app/shared/utils/dictionary';
import {ActivatedRoute, Router} from '@angular/router';
import { ClipboardService } from 'ngx-clipboard';
import { isBlank } from 'src/app/shared/utils/unit';
import {FormModalService} from "../../../shared/form-modal/form-modal.service";
import {TtI18nBase} from "../../../shared/i18n/tt-i18n.base";
import {I18nService} from "../../../core/services/i18n.service";
import {map} from "rxjs/operators";
import {FilterMode} from "../../../interface/base";

export type HandleOkType =
  | 'create'
  | 'edit'
  | 'copy'
  | 'share';

@Component({
  selector: 'app-metric',
  templateUrl: './metric.component.html',
  styleUrls: ['./metric.component.css']
})
export class MetricComponent extends TtI18nBase implements OnInit, AfterViewInit {
  FilterMode = FilterMode
  metricOwnerTabs = ['My Metrics', 'All Metrics'];
  metricTypeTabs = [
    'Per-Actor Metrics',
    'Custom Metrics & Ratios',
    'Compound Metrics'
  ];
  originalMetrics: any = [];
  filteredMetrics: any = [];
  isModalVisible = false;
  isShareModalVisible = false;
  shareUrl = null;
  handleOkType: HandleOkType;
  currentSelectedMetricOwnerIndex = 0;

  get username() {
    return this.cms.username
  }

  constructor(
    private metricService: MetricService,
    private cms: CommonService,
    private router: Router,
    private activeRoute: ActivatedRoute,
    private clipboardService: ClipboardService,
    private formModalService: FormModalService,
    protected i18nService: I18nService
  ) {
    super(i18nService)
  }

  ngOnInit() {
    this.initData();
  }

  ngAfterViewInit(): void {
    this.initShare();
  }

  isSuperman() {
    return this.cms.isSuperman()
  }

  initData() {
    this.initMetrics(0);
    this.initMetrics(1);
  }

  initMetrics(fetchAll) {
    this.metricService.listMetrics({
      fetch_all: fetchAll,
      table_id: 1
    }).subscribe(v => {
      if (!v) {
        this.originalMetrics[fetchAll] = [[], [], []];
        this.filteredMetrics[fetchAll] = [[], [], []];
        return;
      }
      const metrics = [
        (v as Array<any>).filter(
          x => x['type'] === 'per_actor_metric'
        ).sort((a, b) => b.update_time - a.update_time),
        (v as Array<any>).filter(
          x => x['type'] !== 'per_actor_metric'
        ).sort((a, b) => b.update_time - a.update_time),
        []
      ];
      this.originalMetrics[fetchAll] = metrics;
      this.filteredMetrics[fetchAll] = metrics;
      this.metricService.getCompositeMetricList(fetchAll)
        .pipe(map(v => v.sort((a, b) => b.update_time - a.update_time)))
        .subscribe(list => {
        this.originalMetrics[fetchAll][2] = list
        this.filteredMetrics[fetchAll][2] = list
      })
    });
  }


  initShare() {
    const params = this.activeRoute.snapshot.queryParams;
    if (params.hasOwnProperty('metric_id')) {
      this.edit(params['metric_id'], +params['compound'] + 1);
    }
  }

  /** common */
  onSelectedMetricOwnerChange(event: { index: number; tab: NzTabComponent; }) {
  }

  handleCancel(): void {
    if (this.handleOkType === 'share') {
      this.isShareModalVisible = false;
    } else {
      this.isModalVisible = false;
    }
  }

  copyToClipboard() {
    this.clipboardService.copyFromContent(
      this.shareUrl
    );
  }

  /** list页面入口 */
  share(id: string, idx?: number) {
    this.shareUrl = `${getUrlPrefix()}/metric/?metric_id=${id}${idx === 2 ? '&compound=1' : ''}`;
    this.isShareModalVisible = true;
    this.handleOkType = 'share';

  }

  explore(id: string, idx?: number) {
    this.router.navigate(['/analysis/explore'], {queryParams: {type: 'metric', id, compound: idx === 2 ? 1 : 0}})
  }

  add(event: MouseEvent) {
    this.formModalService.showMetricModal()
      .subscribe(data => {
        if (data.status === 'Success') {
          this.initData()
        }
      })
  }

  delete(ownerType: number, metricType: number, id: string): void {
    if (metricType == 2) {
      this.metricService.delCompositeMetric(id).subscribe(v => {
        this.initData()
      })
      return
    }
    this.metricService
      .deleteMetric({ metric_id: id })
      .subscribe(v => {
        this.originalMetrics[ownerType][metricType] = this.originalMetrics[ownerType][metricType]
          .filter(x => x.id !== id);
        this.initData();
      });
  }

  edit(id: string, idx?: number) {
    this.formModalService.showMetricModal('Edit', {id, isCompound: idx === 2})
      .subscribe(data => {
        if (data.status === 'Success') {
          this.initData()
        }
      })
  }

  copy(id: string, idx?: number) {
    this.formModalService.showMetricModal('Copy', {id, isCompound: idx === 2})
      .subscribe(data => {
        if (data.status === 'Success') {
          this.initData()
        }
      })
  }

  /** search method */
  onKeyup(event: any, ownerType: number) {
    const searchValue = event.target.value;
    if (!isBlank(searchValue.trim())) {
      this.filteredMetrics[ownerType] = this.originalMetrics[ownerType].map(
        x => {
          return x.filter(xx =>
            !isBlank(xx.name) && xx.name.toLowerCase().indexOf(searchValue.toLowerCase()) !== -1
          );
        }
      );
    } else {
      this.filteredMetrics[ownerType] = this.originalMetrics[ownerType];
    }
  }

}
