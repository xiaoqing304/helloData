import {NgModule} from "@angular/core";
import {Routes, RouterModule} from "@angular/router";

import {SharedModule} from "../shared/shared.module";
import {LayoutComponent} from "../layout/layout.component";
import {DragDropModule} from "@angular/cdk/drag-drop";
import {ErrorComponent} from "./error/error.component";
import {BaseGuardGuard} from "../shared/base-guard.guard";
import {AnalysisModule} from "./analysis/analysis.module";
import {routes as aRoutes} from "./analysis/analysis-routing.module";
// import {CrowdModule} from "./crowd/crowd.module";
// import {routes as CRoutes} from "./crowd/crowd-routing.module";
import {AnalysisComponent} from "./analysis/analysis.component";
import {ExploreJumpComponent} from "./analysis/explore/explore-filter/explore-jump/explore-jump.component";
import {HomeComponent} from './home/home.component';
import {DevelopingComponent} from './developing/developing.component';
import {OpenAppComponent} from './open-app/open-app.component';
import {LoadedGuard} from "../core/loaded.guard";
import {ExploreAnalyticsModule} from "./explore-analytics/explore-analytics.module";
import {EventComponent} from "./explore-analytics/event/event.component";
import { DashboardListComponent } from './dashboard-list/dashboard-list.component';
import {LayoutModule} from "../layout/layout.module";
import {routes as dRoutes, routesHasGuard} from "./analysis/dashboard/dashboard.module";
import { LocationReloadComponent } from './location-reload/location-reload.component';
import {ExploreAnalyticsComponent} from "./explore-analytics/explore-analytics.component";
import {FunnelAnalyticsComponent} from "./explore-analytics/funnel-analytics/funnel-analytics.component";
import {RetainAnalyticsComponent} from "./explore-analytics/retain-analytics/retain-analytics.component";
import {
  DistributionAnalyticsComponent
} from "./explore-analytics/distribution-analytics/distribution-analytics.component";
import {DetailQueryComponent} from './explore-analytics/detail-query/detail-query.component';
import {PathAnalyticsComponent} from "./explore-analytics/path-analytics/path-analytics.component";
import {IntervalAnalyticsComponent} from './explore-analytics/interval-analytics/interval-analytics.component';

const routes: Routes = [
  {path: "home", component: HomeComponent},
  {
    path: 'error',
    component: ErrorComponent
  },
  {
    path: 'open-app/:scheme/:reportId',
    component: OpenAppComponent
  },
  {
    path: 'location-reload',
    component: LocationReloadComponent
  },
  {
    path: '_report',
    children: routesHasGuard,
  },
  {
    path: 'q/:id',
    component: ExploreJumpComponent,
  },
  {
    path: "",
    component: LayoutComponent,
    canActivate: [LoadedGuard],
    children: [
      {path: "", redirectTo: '/home', pathMatch: 'full'},
      {
        path: 'meta',
        loadChildren: () => import('./meta/meta.module').then(m => m.MetaModule)
      },
      {
        path: 'dashboard',
        component: DashboardListComponent,
        children: dRoutes,
      },
      {
        path: "explore-analytics",
        component: ExploreAnalyticsComponent,
        children: [
          {
            path: 'event',
            children: [
              {path: '', component: EventComponent},
              {path: ':app', component: EventComponent},
              {path: ':app/:query', component: EventComponent},
            ]
          },
          {
            path: 'funnel',
            children: [
              {path: '', component: FunnelAnalyticsComponent},
              {path: ':app', component: FunnelAnalyticsComponent},
              {path: ':app/:query', component: FunnelAnalyticsComponent},
            ]
          },
          {
            path: 'retain',
            children: [
              {path: '', component: RetainAnalyticsComponent},
              {path: ':app', component: RetainAnalyticsComponent},
              {path: ':app/:query', component: RetainAnalyticsComponent},
            ],
          },
          {
            path: 'distribution',
            children: [
              {path: '', component: DistributionAnalyticsComponent},
              {path: ':app', component: DistributionAnalyticsComponent},
              {path: ':app/:query', component: DistributionAnalyticsComponent},
            ]
          },
          {
            path: 'interval',
            children: [
              {path: '', component: IntervalAnalyticsComponent},
              {path: ':app', component: IntervalAnalyticsComponent},
              {path: ':app/:query', component: IntervalAnalyticsComponent},
            ]
          },
          {
            path: 'samples',
            children: [
              {path: '', component: DetailQueryComponent},
              {path: ':app', component: DetailQueryComponent},
              {path: ':app/:query', component: DetailQueryComponent},
            ]
          },
          {
            path: 'path',
            children: [
              {path: '', component: PathAnalyticsComponent},
              {path: ':app', component: PathAnalyticsComponent},
              {path: ':app/:query', component: PathAnalyticsComponent},
            ]
          },
        ]
      },
      {
        path: "analysis",
        children: aRoutes,
      },
      {
        path: "crowd",
        // component: DevelopingComponent,
        loadChildren: () => import('./crowd/crowd.module').then(m => m.CrowdModule)
      },
      {
        path: "**",
        component: DevelopingComponent,
      },
    ]
  },
  {
    path: '**',
    component: HomeComponent,
  }
];

@NgModule({
  imports: [
    SharedModule,
    DragDropModule,
    AnalysisModule,
    ExploreAnalyticsModule,
    // CrowdModule,
    RouterModule.forRoot(routes),
    LayoutModule,
  ],
  declarations: [
    ErrorComponent,
    HomeComponent,
    DevelopingComponent,
    OpenAppComponent,
    DashboardListComponent,
    LocationReloadComponent
  ],
  exports: [RouterModule]
})
export class RoutesModule {
}
