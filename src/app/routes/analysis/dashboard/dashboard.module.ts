import { NgModule } from '@angular/core';
import { CommonModule } from '@angular/common';
import {RouterModule, Routes} from "@angular/router";
import {SharedModule} from "../../../shared/shared.module";
import { DashboardTableComponent } from './dashboard-table/dashboard-table.component';
import { DashboardChartsComponent } from './dashboard-charts/dashboard-charts.component';
import { DashboardFormComponent } from './dashboard-charts/dashboard-form/dashboard-form.component';
import { ChartsListComponent } from './dashboard-charts/charts-list/charts-list.component';
import { DashboardCardListComponent } from './dashboard-table/dashboard-card-list/dashboard-card-list.component';
import { CardRowComponent } from './dashboard-table/dashboard-card-list/card-row/card-row.component';
import {DashboardGuard} from "./dashboard.guard";

export const routes: Routes = [
  // { path: '', component: DashboardTableComponent, canActivate: [DashboardGuard], data: {keep: true, animation: 'List'}},
  { path: ':id', component: DashboardChartsComponent },
  { path: ':id/:chart', component: DashboardChartsComponent }
];

export const routesHasGuard = [
  // { path: '', component: DashboardTableComponent, canActivate: [DashboardGuard], data: {keep: true, animation: 'List'}},
  { path: ':id', canActivate: [DashboardGuard], component: DashboardChartsComponent },
  { path: ':id/:chart', canActivate: [DashboardGuard], component: DashboardChartsComponent }
];

@NgModule({
  declarations: [
    DashboardTableComponent,
    DashboardChartsComponent,
    DashboardFormComponent,
    ChartsListComponent,
    DashboardCardListComponent,
    CardRowComponent
  ],
  imports: [
    CommonModule,
    SharedModule,
  ]
})
export class DashboardModule { }
