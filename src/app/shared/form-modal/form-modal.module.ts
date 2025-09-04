import { NgModule } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ModalHostDirective } from './modal-host.directive';
import { FormModalComponent } from './form-modal/form-modal.component';
import {MetricEditModalComponent} from "./modals/metric-edit-modal/metric-edit-modal.component";
import {FunnelEditModalComponent} from "./modals/funnel-edit-modal/funnel-edit-modal.component";
import {FunnelFilterComponent} from "./modals/funnel-edit-modal/funnel-filter/funnel-filter.component";
import {FormsModule} from "@angular/forms";
import {NgZorroAntdModule} from "ng-zorro-antd";
import {ScrollingModule} from "@angular/cdk/scrolling";
import {SharedModule} from "../shared.module";
import { CompositeFormComponent } from './modals/metric-edit-modal/composite-form/composite-form.component';
import {FilterEditComponent} from "./modals/filter-edit/filter-edit.component";
import { ShareModalComponent } from './modals/share-modal/share-modal.component';
import { AskFormComponent } from './modals/ask-form/ask-form.component';
import { CohortFormModalComponent } from './modals/cohort-form-modal/cohort-form-modal.component';
import { CohortCommonFormComponent } from './modals/cohort-form-modal/cohort-common-form/cohort-common-form.component';
import { CohortMeasureFormComponent } from './modals/cohort-form-modal/cohort-measure-form/cohort-measure-form.component';
import { MultiNumberInputComponent } from './modals/cohort-form-modal/cohort-measure-form/multi-number-input/multi-number-input.component';
import { CohortTimePickComponent } from './modals/cohort-form-modal/cohort-time-pick/cohort-time-pick.component';
import { CohortActivityPickComponent } from './modals/cohort-form-modal/cohort-activity-pick/cohort-activity-pick.component';
import { CrowdFormComponent } from './modals/crowd-form/crowd-form.component';
import {CrowdFilterGroupComponent} from "./modals/crowd-form/crowd-filter-group/crowd-filter-group.component";
import {OverlayContainer} from "@angular/cdk/overlay";
import {CustomOverlayContainer} from "../CustomOverlayContainer";
import { DashboardChartFormModalComponent } from './modals/dashboard-chart-form-modal/dashboard-chart-form-modal.component';
import { DashboardFormComponent } from './modals/dashboard-form/dashboard-form.component';
import { DragSortListComponent } from './modals/dashboard-form/drag-sort-list/drag-sort-list.component';
import { DatabaseFormComponent } from './modals/database-form/database-form.component';
import { FactFormGroupComponent } from './modals/database-form/fact-form-group/fact-form-group.component';
import { DimBroadcastFormGroupComponent } from './modals/database-form/dim-broadcast-form-group/dim-broadcast-form-group.component';
import { DimDailyFormGroupComponent } from './modals/database-form/dim-daily-form-group/dim-daily-form-group.component';
import { ColumnSelectComponent } from './modals/database-form/column-select/column-select.component';
import { NzCodeEditorModule } from 'ng-zorro-antd/code-editor';
import { SqlInputComponent } from './modals/database-form/sql-input/sql-input.component';
import { LinkLookupComponent } from './modals/database-form/link-lookup/link-lookup.component';
import { TableFieldFormComponent } from './modals/table-field-form/table-field-form.component';
import {FieldsValuesComponent} from "./modals/table-field-form/fields-values/fields-values.component";
import { TextRunResultComponent } from './modals/table-field-form/text-run-result/text-run-result.component';
import { PermissionStaffSelectComponent } from './modals/dashboard-form/permission-staff-select/permission-staff-select.component';
import { PermissionFormComponent } from './modals/permission-form/permission-form.component';
import { PublicUserFormModalComponent } from './modals/public-user-form-modal/public-user-form-modal.component';
import { UserTabModalComponent } from './modals/user-tab-modal/user-tab-modal.component';

@NgModule({
  declarations: [
    ModalHostDirective,
    FormModalComponent,
    MetricEditModalComponent,
    FunnelEditModalComponent,
    FunnelFilterComponent,
    CompositeFormComponent,
    FilterEditComponent,
    ShareModalComponent,
    AskFormComponent,
    CohortFormModalComponent,
    CohortCommonFormComponent,
    CohortMeasureFormComponent,
    MultiNumberInputComponent,
    CohortTimePickComponent,
    CohortActivityPickComponent,
    CrowdFormComponent,
    CrowdFilterGroupComponent,
    DashboardChartFormModalComponent,
    DashboardFormComponent,
    DragSortListComponent,
    DatabaseFormComponent,
    FactFormGroupComponent,
    DimBroadcastFormGroupComponent,
    DimDailyFormGroupComponent,
    ColumnSelectComponent,
    SqlInputComponent,
    LinkLookupComponent,
    TableFieldFormComponent,
    FieldsValuesComponent,
    TextRunResultComponent,
    PermissionStaffSelectComponent,
    PermissionFormComponent,
    PublicUserFormModalComponent,
    UserTabModalComponent
  ],
  imports: [
    CommonModule,
    FormsModule,
    NgZorroAntdModule,
    ScrollingModule,
    SharedModule,
    NzCodeEditorModule
  ],
  exports: [
    FormModalComponent,
    MetricEditModalComponent,
    FunnelEditModalComponent,
    CohortFormModalComponent,
    CohortCommonFormComponent,
    CohortTimePickComponent,
    CrowdFormComponent,
    DatabaseFormComponent,
    FilterEditComponent
  ],
  entryComponents: [
    MetricEditModalComponent,
    FunnelEditModalComponent,
    FilterEditComponent,
    ShareModalComponent,
    CrowdFormComponent,
    DashboardChartFormModalComponent,
    DatabaseFormComponent,
    LinkLookupComponent,
    TableFieldFormComponent
  ],
  providers: [
    {provide: OverlayContainer, useClass: CustomOverlayContainer}
  ]
})
export class FormModalModule { }
