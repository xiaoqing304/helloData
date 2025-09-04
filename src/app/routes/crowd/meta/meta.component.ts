import { Component, OnInit } from '@angular/core';


const menus = [
  {
    name: "分群列表",
    icon: "deployment-unit",
    children: [
      {
        name: "用户分群",
        path: "/crowd/user-management",
//         icon: "bell"
      },
    ]
  },
  {
    name: "细查列表",
    icon: "fund-projection-screen",
    children: [
      {
        name: "用户细查",
        path: "/crowd/user-check",
//         icon: "bell"
      },
    ]
  },
  {
    name: "人群审批",
    icon: "audit",
    path: "/crowd/exam-order",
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
