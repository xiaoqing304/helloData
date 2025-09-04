import { NgModule } from '@angular/core';
import { CommonModule } from '@angular/common';
import {RouterModule, Routes} from "@angular/router";
import {ExploreComponent} from "./explore.component";
import {ExploreTimeComponent} from "./explore-filter/explore-time/explore-time.component";
import {ExploreTableComponent} from "./explore-filter/explore-table/explore-table.component";
import {ExploreDistributionComponent} from "./explore-filter/explore-distribution/explore-distribution.component";
import {ExplorePieComponent} from "./explore-filter/explore-pie/explore-pie.component";
import {ExploreNumberComponent} from "./explore-filter/explore-number/explore-number.component";
import {ExploreFilterComponent} from "./explore-filter/explore-filter.component";
import {ExploreSamplesComponent} from "./explore-filter/explore-samples/explore-samples.component";
import {ExploreBarComponent} from "./explore-filter/explore-bar/explore-bar.component";
import {ExplorePathComponent} from "./explore-filter/explore-path/explore-path.component";
import {SharedModule} from "../../../shared/shared.module";
import {TabTitleEditComponent} from "./tab-title-edit/tab-title-edit.component";
import {MeasureComponent} from "./explore-filter/measure/measure.component";
import {GroupbyComponent} from "./explore-filter/groupby/groupby.component";
import {FilterComponent} from "./explore-filter/filter/filter.component";
import {DistributionSettingComponent} from "./explore-filter/distribution-setting/distribution-setting.component";
import {PathSettingComponent} from "./explore-filter/path-setting/path-setting.component";
import {ExploreJumpComponent} from "./explore-filter/explore-jump/explore-jump.component";
import { ExploreMiddleJumpComponent } from './explore-middle-jump/explore-middle-jump.component';
import { MeasureSelectComponent } from './explore-filter/measure/measure-select/measure-select.component';
import { ExploreRetentionComponent } from './explore-filter/explore-retention/explore-retention.component';
import { RetentionFilterGroupComponent } from './explore-filter/explore-retention/retention-filter-group/retention-filter-group.component';
import { RetentionParamsComponent } from './explore-filter/explore-retention/retention-params/retention-params.component';
import { ExploreFunnelComponent } from './explore-filter/explore-funnel/explore-funnel.component';
import { FunnelSelectComponent } from './explore-filter/explore-funnel/funnel-select/funnel-select.component';
import { PreventOffscreenComponent } from './prevent-offscreen/prevent-offscreen.component';
import { ExploreAbComponent } from './explore-filter/explore-ab/explore-ab.component';
import { ExperimentSelectComponent } from './explore-filter/explore-ab/experiment-select/experiment-select.component';
import { TransformInputComponent } from './explore-filter/filter/transform-input/transform-input.component';
import {ExploreBoxComponent} from "./explore-filter/explore-box/explore-box.component";
import { BoxSettingComponent } from './explore-filter/explore-box/box-setting/box-setting.component';
import {BaseGuardGuard} from "../../../shared/base-guard.guard";


export const routes: Routes = [
  { path: '', component: ExploreJumpComponent },
  { path: 'middle', component: ExploreMiddleJumpComponent, canActivate: [BaseGuardGuard] },
  { path: 'distribution', component: ExploreComponent, canActivate: [BaseGuardGuard] },
  { path: 'samples', component: ExploreComponent, canActivate: [BaseGuardGuard] },
  { path: 'path', component: ExploreComponent, canActivate: [BaseGuardGuard] },
  { path: 'event', component: ExploreComponent, canActivate: [BaseGuardGuard] },
  { path: 'retention', component: ExploreComponent, canActivate: [BaseGuardGuard] },
  { path: 'ab', component: ExploreComponent, canActivate: [BaseGuardGuard] },
  { path: 'funnel', component: ExploreComponent, canActivate: [BaseGuardGuard] },
  { path: '**', redirectTo: 'event' }
];


@NgModule({
  declarations: [
    ExploreComponent,
    ExploreTimeComponent,
    ExploreTableComponent,
    ExploreDistributionComponent,
    ExplorePieComponent,
    ExploreNumberComponent,
    ExploreFilterComponent,
    ExploreSamplesComponent,
    ExploreBarComponent,
    ExplorePathComponent,
    TabTitleEditComponent,
    MeasureComponent,
    GroupbyComponent,
    FilterComponent,
    DistributionSettingComponent,
    PathSettingComponent,
    ExploreJumpComponent,
    ExploreMiddleJumpComponent,
    MeasureSelectComponent,
    ExploreRetentionComponent,
    RetentionFilterGroupComponent,
    RetentionParamsComponent,
    ExploreFunnelComponent,
    FunnelSelectComponent,
    PreventOffscreenComponent,
    ExploreAbComponent,
    ExperimentSelectComponent,
    TransformInputComponent,
    ExploreBoxComponent,
    BoxSettingComponent
  ],
  exports: [
    PreventOffscreenComponent
  ],
  imports: [
    CommonModule,
    SharedModule,
  ]
})
export class ExploreModule { }
