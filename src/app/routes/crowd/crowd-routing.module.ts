import {NgModule} from '@angular/core';
import {RouterModule, Routes} from "@angular/router";
import {MetaComponent} from './meta/meta.component';
import {CrowdComponent} from "./crowd.component";
import {CrowdUserManagementComponent} from "./crowd-user-management/crowd-user-management.component";
import {CrowdCreateComponent} from "./crowd-create/crowd-create.component";
import {CrowdCreateByFileComponent} from "./crowd-create-by-file/crowd-create-by-file.component";
import {UserPortraitTagManagementComponent} from "./user-portrait-tag-management/user-portrait-tag-management.component";
import {UserBehaviorDataManagementComponent} from "./user-behavior-data-management/user-behavior-data-management.component";
import {ExamOrderListComponent} from "./exam-order-list/exam-order-list.component";
import {ExamOrderDetailComponent} from "./exam-order-list/exam-order-detail/exam-order-detail.component";
import {BaseGuardGuard} from "../../shared/base-guard.guard";
import {CrowdAnalysisComponent} from "./crowd-analysis/crowd-analysis.component";
import {CrowdUserCheckComponent} from './crowd-user-check/crowd-user-check.component';
import {CrowdEventFlowComponent} from './crowd-event-flow/crowd-event-flow.component';

export const routes: Routes = [
      {
        path:'',
        component:MetaComponent,
        children:[
          {path: 'crowd-analysis', component: CrowdAnalysisComponent, },
          {path: 'user-management', component: CrowdUserManagementComponent,data: {keep: true}},
          {path: 'user-check', component: CrowdUserCheckComponent,data: {keep: true}},
          {path: 'event-flow', component: CrowdEventFlowComponent,canDeactivate: [BaseGuardGuard],},
          {path: 'create', component: CrowdCreateComponent, canDeactivate: [BaseGuardGuard], },
          {path: 'create-by-file', component: CrowdCreateByFileComponent, },
          {path: 'exam-order', component: ExamOrderListComponent, data: {keep: true}, },
          {path: 'exam-order/:id', component: ExamOrderDetailComponent, },
          {path: 'user-portrait-tag-management', component: UserPortraitTagManagementComponent, },
          {path: 'user-behavior-data-management', component: UserBehaviorDataManagementComponent, },
          {path: '**', redirectTo: 'user-management'},
        ]
      },
  // {
  //   path: '',
  //   component: CrowdComponent,
  //   children: [
  //     {path: 'crowd-analysis', component: CrowdAnalysisComponent, },
  //     {path: 'user-management', component: CrowdUserManagementComponent, , data: {keep: true}},
  //     {path: 'create', component: CrowdCreateComponent, canDeactivate: [BaseGuardGuard], },
  //     {path: 'create-by-file', component: CrowdCreateByFileComponent, },
  //     {path: 'exam-order', component: ExamOrderListComponent, data: {keep: true}, },
  //     {path: 'exam-order/:id', component: ExamOrderDetailComponent, },
  //     {path: 'user-portrait-tag-management', component: UserPortraitTagManagementComponent, },
  //     {path: 'user-behavior-data-management', component: UserBehaviorDataManagementComponent, },
  //     {path: '**', redirectTo: 'user-management'}
  //   ]
  // },
  {path: '**', redirectTo: 'user-management'}
];

@NgModule({
  imports: [
    RouterModule.forChild(routes)
  ],
  exports: [RouterModule]
})
export class CrowdRoutingModule {
}
