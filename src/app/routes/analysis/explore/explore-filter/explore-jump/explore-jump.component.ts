import {Component, OnInit} from '@angular/core';
import {ActivatedRoute, Router} from "@angular/router";
import {NzNotificationService} from "ng-zorro-antd";
import {ExploreService} from "../../../../../core/services/explore.service";
import {MetricService} from "../../../../../core/services/metric.service";
import {DashboardService} from "../../../../../core/services/dashboard.service";
import {CommonService} from "../../../../../core/services/common.service";
import {ViewStyle} from "../../../../../interface/base";
import {ChartQuery, EventAnalysisQueryFormData} from "../../../../../interface/query";

@Component({
  selector: 'app-explore-jump',
  templateUrl: './explore-jump.component.html',
  styleUrls: ['./explore-jump.component.css']
})
export class ExploreJumpComponent implements OnInit {

  constructor(
    private router: Router,
    private activatedRoute: ActivatedRoute,
    private notification: NzNotificationService,
    private metricService: MetricService,
    private dashboardService: DashboardService,
    private commonService: CommonService,
    private exploreService: ExploreService
  ) { }

  ngOnInit(): void {
    this.init()
  }

  init() {
    if (this.isMinShort()) {
      this.initShare();
    } else {
      switch (this.activatedRoute.snapshot.queryParams.type) {
        case 'explore':
          this.initShare();
          break;
        case 'metric':
          this.initMetric();
          break;
        case 'dashboard':
          this.initDashboard();
          break;
        case 'cohort':
        case 'meta':
        case 'funnel':
          this.jumpTo(ViewStyle.time);
          break;
        case 'funnel_view':
          this.jumpTo(ViewStyle.funnel);
          break;
        default:
          if (this.getQueryId())  {
            this.initShare();
          } else {
            this.jumpTo();
          }
      }
    }
  }

  isMinShort() {
    return /^\/q\/(\w+)/.test(location.pathname);
  }

  getQueryId() {
    const matchID = location.pathname.match(/^\/q\/(\w+)/)
    if (matchID && matchID[1]) {
      return matchID[1];
    }
    const queryParams = this.activatedRoute.snapshot.queryParams
    return queryParams.explore_id || queryParams.id;
  }

  initShare() {
    const exploreId = this.getQueryId();
    if (!exploreId) {
      this.notification.error('分享链接有误。', '请复制正确链接到浏览器中打开。')
      this.jumpTo();
      return
    }
    this.exploreService.shareDetail({short_url: exploreId}).subscribe(v => {
      try {
        const formInfo = JSON.parse(v.detail) as EventAnalysisQueryFormData;
        if (formInfo.EAP && formInfo.projectId) {
          return this.router.navigate([`/explore-analytics/${formInfo.EAP.source || 'event'}/${formInfo.projectId}/${exploreId}`])
        }
        if (this.isABExplore(formInfo)) {
          return this.jumpToAb();
        }
        this.loadTableFields(formInfo)
        this.jumpTo(<ViewStyle>formInfo.view);
      } catch (e) {
        this.jumpTo();
      }
    }, error => this.jumpTo())
  }

  initMetric() {
    const id = this.activatedRoute.snapshot.queryParams.id;
    if (!id) {
      this.notification.error('链接有误。', '请复制正确链接到浏览器中打开。')
      this.jumpTo();
      return
    }
    if (+this.activatedRoute.snapshot.queryParams.compound) {
      this.jumpTo(ViewStyle.time);
      return
    }
    this.metricService.getMetricDetail({metric_id: id}).subscribe(metric => {
      if (metric['metric_type'] === 'per_actor_metric') {
        this.loadTableFields(metric)
        this.jumpTo(ViewStyle.distribution)
      } else {
        this.jumpTo(ViewStyle.time)
      }
    })
  }

  initDashboard () {
    const {chart_id, dashboard_id} = this.activatedRoute.snapshot.queryParams
    if (!chart_id || !dashboard_id) {
      this.notification.error('链接有误。', '请复制正确链接到浏览器中打开。')
      this.jumpTo();
      return
    }
    this.dashboardService.getChartInfo(dashboard_id, chart_id).subscribe(v => {
      try {
        if (v.creator === this.commonService.username || this.commonService.isSuperman()) {
          this.exploreService.formDashboard = {id: dashboard_id, chart: chart_id};
        }
        const dashboardDetail = JSON.parse(v.query_info);
        if (this.isABExplore(dashboardDetail)) {
          return this.jumpToAb();
        }
        this.loadTableFields(dashboardDetail)
        this.jumpTo(<ViewStyle>dashboardDetail.view);
      } catch (e) {
        this.jumpTo();
      }
    })
  }

  isABExplore(params: any) {
    return params?.drill_state?.ab_setting?.experiment
  }

  jumpToAb() {
    const {chart_id, dashboard_id} = this.activatedRoute.snapshot.queryParams
    if (chart_id && dashboard_id) {
      this.router.navigate(['/analysis/explore/ab'], {replaceUrl: true, queryParams: {...this.activatedRoute.snapshot.queryParams}});
    } else {
      this.router.navigate(['/analysis/explore/ab'], {replaceUrl: true, queryParams: {id: this.getQueryId()}});
    }
  }

  jumpTo(view?: ViewStyle) {
    console.log("J", view)
    let path = '/analysis/explore';
    if (!view) {
      this.router.navigate([path + '/event'], {replaceUrl: true, queryParams: {id: this.getQueryId()}});
      return;
    }
    const queryParams = {...this.activatedRoute.snapshot.queryParams};
    if (this.isMinShort()) {
      queryParams.id = this.getQueryId();
    }
    switch (view) {
      case ViewStyle.distribution:
      case ViewStyle.box:
        path += '/distribution';
        break;
      case ViewStyle.samples:
        path += '/samples';
        break;
      case ViewStyle.path:
        path += '/path';
        break;
       case ViewStyle.retention_tendency:
       case ViewStyle.retention_matrix:
        path += '/retention';
        break;
      case ViewStyle.funnel:
      case ViewStyle.funnel_trend:
        path += '/funnel';
        break;
      default:
        path += '/event';
    }
    this.router.navigate([path], {queryParams, replaceUrl: true});
  }

  loadTableFields(queryInfo) {
    const table = queryInfo?.table;
    if (table) {
      const id = typeof table === 'object' ? table.id : table;
      if (id) {
        this.commonService.getDimensionCache({table_id: id}).subscribe()
      }
    }
  }
}
