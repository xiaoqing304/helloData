import { Component, OnInit } from '@angular/core';


const menus = [
  {
    name: "事件管理",
    icon: "appstore",
    children: [
      {
        name: "圈选事件",
        path: "/meta/auto-track",
      },
      {
        name: "埋点事件",
        path: "/meta/user-track",
      },
      {
        name: "埋点验证",
        path: "/meta/track-validate",
      },
    ]
  },
  {
    name: "变量管理",
    icon: "control",
    children: [
      {
        name: "事件变量",
        path: "/meta/events-variable",
//         icon: "bell"
      },
      {
        name: "用户变量",
        path: "/meta/user-variable",
//         icon: "history"
      },
    ]
  },
  {
    name: "自定义",
    icon: "radius-setting",
    children: [
      {
        name: "计算指标",
        path: "/meta/calculation-index",
      },
      {
        name: "合并事件",
        path: "/meta/events-combine",
      },
    ]
  },
  {
    name: "系统预置",
    icon: "deployment-unit",
    children: [
      {
        name: "预定义维度",
        path: "/meta/predefined-dimension",
      },
      {
        name: "预定义指标",
        path: "/meta/predefined-metric",
      },
    ]
  },
  {
    name: "批量操作",
    icon: "radius-setting",
    children: [
      {
        name: "批量操作",
        path: "/meta/batch-option",
      },
    ]
  }
]

@Component({
  selector: 'app-meta',
  templateUrl: './meta.component.html',
  styleUrls: ['./meta.component.less']
})
export class MetaComponent implements OnInit {

  menus = menus;
  constructor() { }

  ngOnInit(): void {
  }

}
