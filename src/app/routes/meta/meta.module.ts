import {NgModule} from '@angular/core';
import {CommonModule} from '@angular/common';
import {MetaComponent} from './meta/meta.component';
import {AutoTrackListComponent} from './auto-track-list/auto-track-list.component';
import {MetaRoutingModule} from "./meta-routing.module";
import {LayoutModule} from "../../layout/layout.module";
import {UserTrackComponent} from './user-track/user-track.component';
import {EventsVariableComponent} from './events-variable/events-variable.component';
import {UserVariableComponent} from './user-variable/user-variable.component';
import {PredefinedDimensionComponent} from './predefined-dimension/predefined-dimension.component';
import {AutoTrackViewComponent} from './auto-track-list/auto-track-view/auto-track-view.component';
import {SharedModule} from "../../shared/shared.module";
import {
  AutoTrackSelectorComponent
} from './auto-track-list/auto-track-view/auto-track-selector/auto-track-selector.component';
import {
  DeviceWindowComponent
} from './auto-track-list/auto-track-view/auto-track-selector/device-window/device-window.component';
import {
  AutoTrackFormComponent
} from './auto-track-list/auto-track-view/auto-track-selector/auto-track-form/auto-track-form.component';
import {TrackValidateComponent} from './track-validate/track-validate.component';
import {BusinessTagSelectComponent} from './auto-track-list/business-tag-select/business-tag-select.component';
import {PointMoreComponent} from './auto-track-list/point-more/point-more.component';
import {NzCodeEditorModule} from 'ng-zorro-antd/code-editor';
import {EventFormComponent} from './event-form/event-form.component';
import {EventDetailFormComponent} from './event-detail-form/event-detail-form.component';
import {VariableFormComponent} from './events-variable/variable-form/variable-form.component';
import {VariableDrawComponent} from './events-variable/variable-draw/variable-draw.component';
import {CommonDrawComponent} from './events-variable/common-draw/common-draw.component';
import {CorrelationListComponent} from './events-variable/correlation-list/correlation-list.component';
import {PredefinedMetricComponent} from './predefined-metric/predefined-metric.component';
import {
  BusinessTagModalComponent
} from './auto-track-list/business-tag-select/business-tag-modal/business-tag-modal.component';
import {BatchOptionComponent} from './batch-option/batch-option.component';
import {DownloadTableComponent} from './user-track/download-table/download-table.component';
import {CalculationIndexComponent} from './calculation-index/calculation-index.component';
import {CalculationInfoComponent} from './calculation-index/calculation-info/calculation-info.component';
import {CalculationFormulaComponent} from './calculation-index/calculation-formula/calculation-formula.component';
import {CalculationModalComponent} from './calculation-index/calculation-modal/calculation-modal.component';
import {EventsCombineComponent} from './events-combine/events-combine.component';
import {EventsCombineFormComponent} from './events-combine/events-combine-form/events-combine-form.component';
import { ExpressionCellComponent } from './calculation-index/calculation-formula/expression-cell/expression-cell.component';
import { EnumTableComponent } from './events-variable/enum-table/enum-table.component';
import { VersionDiffComponent } from './user-track/version-diff/version-diff.component';
import { RelationDescComponent } from './events-variable/relation-desc/relation-desc.component';


@NgModule({
  declarations: [
    MetaComponent,
    AutoTrackListComponent,
    UserTrackComponent,
    EventsVariableComponent,
    UserVariableComponent,
    PredefinedDimensionComponent, AutoTrackViewComponent, AutoTrackSelectorComponent, DeviceWindowComponent,
    AutoTrackFormComponent, TrackValidateComponent, BusinessTagSelectComponent, PointMoreComponent,
    VariableFormComponent, VariableDrawComponent, CommonDrawComponent, CorrelationListComponent,
    EventFormComponent, EventDetailFormComponent, PredefinedMetricComponent, BusinessTagModalComponent,
    BatchOptionComponent, DownloadTableComponent,
    EventsCombineComponent, EventsCombineFormComponent,
    CalculationIndexComponent, CalculationInfoComponent, CalculationFormulaComponent, CalculationModalComponent, ExpressionCellComponent, EnumTableComponent, VersionDiffComponent, RelationDescComponent,
  ],
  imports: [
    CommonModule,
    LayoutModule,
    MetaRoutingModule,
    SharedModule,
    NzCodeEditorModule,
  ]
})
export class MetaModule {
}
