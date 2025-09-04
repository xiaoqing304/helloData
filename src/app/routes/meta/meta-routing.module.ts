import {NgModule} from '@angular/core';
import {RouterModule, Routes} from "@angular/router";
import {BaseGuardGuard} from "../../shared/base-guard.guard";
import {MetaComponent} from "./meta/meta.component";
import {AutoTrackListComponent} from "./auto-track-list/auto-track-list.component";
import {DevelopingComponent} from "../developing/developing.component";
import {AutoTrackViewComponent} from "./auto-track-list/auto-track-view/auto-track-view.component";
import {TrackValidateComponent} from "./track-validate/track-validate.component";
import {UserTrackComponent} from './user-track/user-track.component';
import {EventsVariableComponent} from "./events-variable/events-variable.component";
import {PredefinedMetricComponent} from './predefined-metric/predefined-metric.component';
import {BatchOptionComponent} from './batch-option/batch-option.component';
import {CalculationIndexComponent} from './calculation-index/calculation-index.component';
import {PredefinedDimensionComponent} from './predefined-dimension/predefined-dimension.component';
import {UserVariableComponent} from './user-variable/user-variable.component';
import {EventsCombineComponent} from './events-combine/events-combine.component';
import { VersionDiffComponent } from './user-track/version-diff/version-diff.component';


export const routes: Routes = [
  {
    path: '',
    component: MetaComponent,
    children: [
      {
        path: 'auto-track',
        children: [
          {path: '', component: AutoTrackListComponent},
          {path: 'view', component: AutoTrackViewComponent},
        ]
      },
      {
        path: 'user-track',component: UserTrackComponent
      },
      {
        path: 'user-track-version/:id',component: VersionDiffComponent
      },
      {
        path: 'events-variable', component: EventsVariableComponent
      },
      {
        path: 'events-combine', component: EventsCombineComponent
      },
      {
        path: 'track-validate', component: TrackValidateComponent
      },
      {
        path:'predefined-metric', component:PredefinedMetricComponent
      },
      {
        path:'predefined-dimension', component:PredefinedDimensionComponent
      },
      {
        path:'user-variable', component:UserVariableComponent
      },
      {
        path:'batch-option', component:BatchOptionComponent
      },
      {
        path:'calculation-index', component:CalculationIndexComponent
      },
      {
        path: '', redirectTo: 'auto-track'
      },
      {
        path: '**', component: DevelopingComponent
      }
    ]
  },
  // {
  //   path: '/q/:id',
  //   component: AnalysisComponent,
  //   children: eRoutes,
  //   canActivate: [BaseGuardGuard]
  // },
  {path: '**', component: DevelopingComponent}
];

@NgModule({
  imports: [
    RouterModule.forChild(routes)
  ],
  exports: [RouterModule]
})
export class MetaRoutingModule {
}
