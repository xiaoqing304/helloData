import {NgModule} from '@angular/core';
import {RouterModule, Routes} from "@angular/router";
import {AnalysisComponent} from "./analysis.component";
import {PathComponent} from "./path/path.component";
import {CohortComponent} from "./cohort/cohort.component";
import {MetricComponent} from "./metric/metric.component";
import {MetaComponent} from "./meta/meta.component";
import {HelpComponent} from "./help/help.component";
import {FilterManagerComponent} from "./filter-manager/filter-manager.component";
import {AlarmManagerComponent} from "./alarm-manager/alarm-manager.component";
import {FunnelManagerComponent} from "./funnel-manager/funnel-manager.component";
import {HistoryManagerComponent} from "./history-manager/history-manager.component";
import {TableFieldsManageComponent} from "./meta/table-fields-manage/table-fields-manage.component";
import {BaseGuardGuard} from "../../shared/base-guard.guard";
import {routes as dRoutes, DashboardModule} from "./dashboard/dashboard.module";
import {routes as eRoutes, ExploreModule} from "./explore/explore.module";
import {LayoutComponent} from "../../layout/layout.component";


export const routes: Routes = [
  {
    path: '',
    component: AnalysisComponent,
    children: [
      {
        path: 'explore',
        children: eRoutes,
        canActivate: [BaseGuardGuard]
      },
      // {
      //   path: 'dashboard',
      //   children: dRoutes,
      //   canActivate: [BaseGuardGuard]
      // },
      // {path: 'path', component: PathComponent, canActivate: [BaseGuardGuard]},
      // {path: 'cohort', component: CohortComponent, canActivate: [BaseGuardGuard]},
      // {path: 'funnel', component: FunnelManagerComponent, canActivate: [BaseGuardGuard]},
      // {path: 'metric', component: MetricComponent, canActivate: [BaseGuardGuard]},
      {path: 'meta', component: MetaComponent, canActivate: [BaseGuardGuard]},
      {path: 'meta/:tableId', component: TableFieldsManageComponent, canActivate: [BaseGuardGuard]},
      {path: 'help', component: HelpComponent},
      {path: 'history', component: HistoryManagerComponent, canActivate: [BaseGuardGuard]},
      {path: 'filter', component: FilterManagerComponent, canActivate: [BaseGuardGuard]},
      {path: 'test', component: PathComponent},
      {
        path: 'alarm',
        children: [
          {path: 'list', component: AlarmManagerComponent},
          {path: 'records', component: AlarmManagerComponent},
          {path: 'report', component: AlarmManagerComponent},
        ],
        canActivate: [BaseGuardGuard]
      },
    ]
  },
];

@NgModule({
  imports: [
    ExploreModule, DashboardModule,
    // RouterModule.forChild(routes)
  ],
  exports: [RouterModule]
})
export class AnalysisRoutingModule {
}
