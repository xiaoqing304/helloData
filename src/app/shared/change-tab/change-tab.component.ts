import {Component,Input, OnInit} from '@angular/core';
import { CommonService } from 'src/app/core/services/common.service';
import { DashboardService } from 'src/app/core/services/dashboard.service';
import { TrackServerReqService } from 'src/app/core/services/track-server-req.service';
import { Router } from '@angular/router';

const crowdMenu = [
  {label:'分群列表',value:'/crowd/user-management'},
  {label:'细查列表',value:'/crowd/user-check'},
  {label:'人群审批',value:'/crowd/exam-order'}
]
@Component({
  selector: 'app-change-tab',
  templateUrl: './change-tab.component.html',
  styleUrls: ['./change-tab.component.less']
})
export class ChangeTabComponent implements OnInit{
  menuList = []
  menuType = ''
  exploreAnalyticsMenu = [
    {label:'事件分析',value:`/explore-analytics/event/${this.projectId}`},
    {label:'漏斗分析',value:`/explore-analytics/funnel/${this.projectId}`},
    {label:'留存分析',value:`/explore-analytics/retain/${this.projectId}`},
    {label:'分布分析',value:`/explore-analytics/distribution/${this.projectId}`},
    {label:'明细分析',value:`/explore-analytics/samples/${this.projectId}`},
    {label:'用户详情',value:`/crowd/event-flow`},
    {label:'事件流分析',value:`/explore-analytics/path/${this.projectId}`},

  ]
  @Input() set type(v:string){
    this.menuType = v
    this.getMenuList()
  }
  get type(){
    return this.menuType
  }

  constructor(
    private tsr: TrackServerReqService,
    private router:Router
  ) { }

  get projectId (){
    return this.tsr.currentApp.projectId
  }
  ngOnInit(): void {

  }
  
  getMenuList(){
    switch (this.type) {
      case 'crowd':
        this.menuList = crowdMenu
        break;
      case 'explore-analytics':
        this.menuList =  this.exploreAnalyticsMenu
        break;
      default:
        break;
    }
  }

  changeTab(url:string){
    this.router.navigateByUrl(url)
  }


}
