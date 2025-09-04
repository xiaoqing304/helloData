import {
  Component,
  TemplateRef,
  ViewChild,
  OnInit,
  OnDestroy
} from "@angular/core";
import { CommonService } from "../../core/services/common.service";
import { DashboardService } from "../../core/services/dashboard.service";
import { Router, ActivatedRoute, NavigationEnd } from "@angular/router";
import {TtI18nBase} from "../../shared/i18n/tt-i18n.base";
import {I18nService} from "../../core/services/i18n.service";
import {SettingsService} from "../../core/services/settings.service";


@Component({
  selector: 'app-analysis',
  templateUrl: './analysis.component.html',
  styleUrls: ['./analysis.component.less']
})
export class AnalysisComponent extends TtI18nBase implements OnInit, OnDestroy {

  currentSideItems = [
    // {
    //   name: "Dashboard",
    //   icon: "dashboard",
    //   path: () => {
    //     return '/analysis/dashboard' +
    //       (this.commonService?.userStyleSetting?.dashboard_id ? "/" + this.commonService.userStyleSetting.dashboard_id : '');
    //   },
    // },
    {
      name: "Explore",
      path: "/analysis/explore/event",
      icon: "compass"
    },
    // {
    //   name: "Samples",
    //   path: "/analysis/explore/samples",
    //   icon: "container"
    // },
    // {
    //   name: "Path",
    //   path: "/analysis/explore/path",
    //   showNew: !localStorage.getItem('_visited_history_Path'),
    //   icon: "node-expand"
    // },
    // {
    //   name: "Distribution",
    //   path: "/analysis/explore/distribution",
    //   icon: "bar-chart"
    // },
    // {
    //   name: "Retention",
    //   path: "/analysis/explore/retention",
    //   icon: "build"
    // },
    // {
    //   name: "AB",
    //   path: "/analysis/explore/ab",
    //   icon: "experiment"
    // },
    // {
    //   name: "Funnel",
    //   path: "/analysis/explore/funnel",
    //   icon: "funnel-plot",
    // },
    {
      name: "Manage",
      icon: "setting",
      iconThem: "outline",
      children: [
        // {
        //   name: "Metric",
        //   path: "/analysis/metric",
        //   icon: "calculator",
        // },
        // {
        //   name: "Cohort",
        //   path: "/analysis/cohort",
        //   icon: "team",
        // },
        // {
        //   name: "FunnelManage",
        //   path: "/analysis/funnel",
        //   icon: "funnel-plot",
        // },
        // {
        //   name: "CustomFilter",
        //   path: "/analysis/filter",
        //   icon: "filter",
        // },
        {
          name: "Setting",
          path: () => "/analysis/meta/" + (this.settingsService.getDefaultTableId()),
          icon: "database",
          iconThem: "outline",
        },
        {
          name: "Alarm",
          path: "/analysis/alarm/list",
          icon: "bell"
        },
        {
          name: "History",
          path: "/analysis/history",
          icon: "history"
        },
      ]
    },

    // {
    //   name: "Help",
    //   isLink: !this.settingsService.isTanTan,
    //   path: () => 'https://alidocs.dingtalk.com/i/nodes/KGZLxjv9VG349wRwhkNqDZnkV6EDybno',
    //   icon: "question-circle"
    // }
  ];
  constructor(
    private settingsService: SettingsService,
    private commonService: CommonService,
    private dashboardService: DashboardService,
    private router: Router,
    protected i18nService: I18nService
  ) {
    super(i18nService)
  }

  ngOnInit() {
  }

  ngOnDestroy() {
  }


}
