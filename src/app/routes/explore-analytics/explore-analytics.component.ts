import { Component, OnInit } from '@angular/core';


const menus = [
  {
    name: "事件分析",
    icon: "appstore",
    path: "/explore-analytics/event",
  },
  {
    name: "漏斗分析",
    icon: "funnel-plot",
    path: "/explore-analytics/funnel",
  },
  {
    name: "留存分析",
    icon: "group",
    path: "/explore-analytics/retain",
  },
  {
    name: "分布分析",
    icon: "bar-chart",
    path: "/explore-analytics/distribution",
  },
  {
    name: "间隔分析",
    icon: "box-plot",
    path: "/explore-analytics/interval",
  },
  {
    name: "明细查询",
    icon: "container",
    path: "/explore-analytics/samples",
  },
  {
    name: "用户详情",
    icon: "user",
    path: "/crowd/event-flow",
  },
  {
    name: "事件流分析",
    icon: "partition",
    path: "/explore-analytics/path",
  }
]

@Component({
  selector: 'app-meta',
  template: `<app-menu-layout [currentSideItems]="menus"></app-menu-layout>`,
  styles: [`:host {width: 100%;height: 100%;}`]
})
export class ExploreAnalyticsComponent implements OnInit {

  menus = menus;
  constructor() { }

  ngOnInit(): void {
  }

}
