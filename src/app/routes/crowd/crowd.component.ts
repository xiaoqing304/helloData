import { Component, OnInit } from '@angular/core';

@Component({
  selector: 'app-crowd',
  template: `<app-menu-layout [currentSideItems]="menus"></app-menu-layout>`,
  styles: [':host{ width: 100%; height: 100%}'],
})
export class CrowdComponent implements OnInit {

  menus = [
    {
      name: "Crowd Management",
      path: "/crowd/user-management",
      icon: "group"
    },
    {
      name: "Crowd analysis",
      icon: "fund",
      path: "/crowd/crowd-analysis",
    },
    {
      name: "Ticket",
      icon: "audit",
      path: "/crowd/exam-order",
    },
    // {
    //   name: "Behavior Data",
    //   path: "/crowd/user-behavior-data-management",
    //   icon: "node-index"
    // },
  ]
  constructor() { }

  ngOnInit(): void {
  }

}
