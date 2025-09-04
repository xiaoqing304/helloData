import { NgModule } from '@angular/core';
import { CommonModule } from '@angular/common';
import { CrowdComponent } from './crowd.component';
import {SharedModule} from "../../shared/shared.module";
import {CrowdRoutingModule} from "./crowd-routing.module";
import {CrowdCreateComponent} from "./crowd-create/crowd-create.component";
import {CrowdCreateByFileComponent} from "./crowd-create-by-file/crowd-create-by-file.component";
import {CrowdUserManagementComponent} from "./crowd-user-management/crowd-user-management.component";
import {UserBehaviorDataManagementComponent} from "./user-behavior-data-management/user-behavior-data-management.component";
import {UserPortraitTagManagementComponent} from "./user-portrait-tag-management/user-portrait-tag-management.component";
import {LayoutModule} from "../../layout/layout.module";
import {FormModalModule} from "../../shared/form-modal/form-modal.module";
import { CreateExaminationComponent } from './crowd-user-management/create-examination/create-examination.component';
import { ExamOrderListComponent } from './exam-order-list/exam-order-list.component';
import { ExamOrderDetailComponent } from './exam-order-list/exam-order-detail/exam-order-detail.component';
import { CrowdAnalysisComponent } from './crowd-analysis/crowd-analysis.component';
import { AnalysisFormComponent } from './crowd-analysis/analysis-form/analysis-form.component';
import { CrowdSelectComponent } from './crowd-analysis/analysis-form/crowd-select/crowd-select.component';
import { CrowdBaseInfoComponent } from './crowd-analysis/crowd-base-info/crowd-base-info.component';
import { EditHistoryComponent } from './crowd-create/edit-history/edit-history.component';
import { CrowdUserCheckComponent } from './crowd-user-check/crowd-user-check.component';
import { MetaComponent } from './meta/meta.component';
import { CrowdEventFlowComponent } from './crowd-event-flow/crowd-event-flow.component';
import {NzCodeEditorModule} from 'ng-zorro-antd/code-editor';


@NgModule({
  declarations: [
    CrowdComponent,
    CrowdCreateComponent,
    CrowdCreateByFileComponent,
    CrowdUserManagementComponent,
    UserBehaviorDataManagementComponent,
    UserPortraitTagManagementComponent,
    CreateExaminationComponent,
    ExamOrderListComponent,
    ExamOrderDetailComponent,
    CrowdAnalysisComponent,
    AnalysisFormComponent,
    CrowdSelectComponent,
    CrowdBaseInfoComponent,
    EditHistoryComponent,
    CrowdUserCheckComponent,
    MetaComponent,
    CrowdEventFlowComponent,
    
  ],
  imports: [
    CommonModule,
    SharedModule,
    LayoutModule,
    CrowdRoutingModule,
    FormModalModule,
    NzCodeEditorModule
  ],
  entryComponents: [
    CreateExaminationComponent
  ]
})
export class CrowdModule { }
