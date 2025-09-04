import { NgModule } from '@angular/core';
import { CommonModule } from '@angular/common';
import { AnalysisRoutingModule } from './analysis-routing.module'
import {AnalysisComponent} from "./analysis.component";
import {PathComponent} from "./path/path.component";
import {CohortComponent} from "./cohort/cohort.component";
import {FilterManagerComponent} from "./filter-manager/filter-manager.component";
import {HelpComponent} from "./help/help.component";
import {MetaComponent} from "./meta/meta.component";
import {MetaDatasetComponent} from "./meta/meta-dataset/meta-dataset.component";
import {TableFieldsComponent} from "./meta/table-fields/table-fields.component";
import {SharedModule} from "../../shared/shared.module";
import {FieldsValuesComponent} from "./meta/table-fields/fields-values/fields-values.component";
import {MetricComponent} from "./metric/metric.component";
import {RetentionComponent} from "./retention/retention.component";
import {AlarmManagerComponent} from "./alarm-manager/alarm-manager.component";
import {AlarmModule} from "../../alarm/alarm.module";
import {LayoutModule} from "../../layout/layout.module";
import { FunnelManagerComponent } from './funnel-manager/funnel-manager.component';
import { HistoryManagerComponent } from './history-manager/history-manager.component';
import { NzCodeEditorModule } from 'ng-zorro-antd/code-editor';
import {FormModalModule} from "../../shared/form-modal/form-modal.module";
import { TableFieldsManageComponent } from './meta/table-fields-manage/table-fields-manage.component';
import { TableCategoriesListComponent } from './meta/table-fields-manage/table-categories-list/table-categories-list.component';
import { TableFieldsListComponent } from './meta/table-fields-manage/table-fields-list/table-fields-list.component';
import {ColorPickerModule} from "ngx-color-picker";

@NgModule({
  declarations: [
    AnalysisComponent,
    PathComponent,
    CohortComponent,
    FilterManagerComponent,
    HelpComponent,
    MetaComponent,
    MetaDatasetComponent,
    TableFieldsComponent,
    FieldsValuesComponent,
    MetricComponent,
    RetentionComponent,
    AlarmManagerComponent,
    FunnelManagerComponent,
    HistoryManagerComponent,
    TableFieldsManageComponent,
    TableCategoriesListComponent,
    TableFieldsListComponent,
  ],
  imports: [
    CommonModule,
    SharedModule,
    LayoutModule,
    AlarmModule,
    AnalysisRoutingModule,
    NzCodeEditorModule,
    FormModalModule,
    ColorPickerModule
  ]
})
export class AnalysisModule { }
