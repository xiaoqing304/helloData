import {NgModule} from '@angular/core';
import {CommonModule} from '@angular/common';
import {EventComponent} from './event/event.component';
import {SharedModule} from "../../shared/shared.module";
import {EventAnalyticFormComponent} from './event/event-analytic-form/event-analytic-form.component';
import {EventPickerComponent} from './event/event-analytic-form/event-picker/event-picker.component';
import {ExploreModule} from "../analysis/explore/explore.module";
import {AnalyticsConfigComponent} from './event/event-analytic-form/analytics-config/analytics-config.component';
import {FiltersTagTextComponent} from './event/event-analytic-form/filters-tag-text/filters-tag-text.component';
import {OverlayModule} from "@angular/cdk/overlay";
import {PortalModule} from "@angular/cdk/portal";
import {FormModalModule} from "../../shared/form-modal/form-modal.module";
import {ExploreAnalyticsComponent} from "./explore-analytics.component";
import {LayoutModule} from "../../layout/layout.module";
import { FunnelAnalyticsComponent } from './funnel-analytics/funnel-analytics.component';
import { CommonContainerComponent } from './common-container/common-container.component';
import { FunnelFormComponent } from './funnel-analytics/funnel-form/funnel-form.component';
import { TimeWindowSelectComponent } from './funnel-analytics/funnel-form/time-window-select/time-window-select.component';
import { FunnelTableComponent } from './funnel-analytics/funnel-table/funnel-table.component';
import {EventFieldsService} from "./event-fields.service";
import { RetainAnalyticsComponent } from './retain-analytics/retain-analytics.component';
import { RetainFormComponent } from './retain-analytics/retain-form/retain-form.component';
import { RetainTableComponent } from './retain-analytics/retain-table/retain-table.component';
import { RetainChartComponent } from './retain-analytics/retain-chart/retain-chart.component';
import { RetentionParamsComponent } from './retain-analytics/retention-params/retention-params.component';
import { DistributionAnalyticsComponent } from './distribution-analytics/distribution-analytics.component';
import { DistributionFormComponent } from './distribution-analytics/distribution-form/distribution-form.component';
import { StepSectionSelectComponent } from './distribution-analytics/distribution-form/step-section-select/step-section-select.component';
import { DistributionPercentNumberComponent } from './distribution-analytics/distribution-form/distribution-percent-number/distribution-percent-number.component';
import { DistributionTableComponent } from './distribution-analytics/distribution-table/distribution-table.component';
import { DetailQueryComponent } from './detail-query/detail-query.component';
import { DetailFormComponent } from './detail-query/detail-form/detail-form.component';
import { PathAnalyticsComponent } from './path-analytics/path-analytics.component';
import { PathFormComponent } from './path-analytics/path-form/path-form.component';
import { IntervalAnalyticsComponent } from './interval-analytics/interval-analytics.component';
import { IntervalFormComponent } from './interval-analytics/interval-form/interval-form.component';
import { IntervalTableComponent } from './interval-analytics/interval-table/interval-table.component';


@NgModule({
  declarations: [
    EventComponent,
    EventAnalyticFormComponent,
    EventPickerComponent,
    AnalyticsConfigComponent,
    FiltersTagTextComponent,
    ExploreAnalyticsComponent,
    FunnelAnalyticsComponent,
    CommonContainerComponent,
    FunnelFormComponent,
    TimeWindowSelectComponent,
    FunnelTableComponent,
    RetainAnalyticsComponent,
    RetainFormComponent,
    RetainTableComponent,
    RetainChartComponent,
    RetentionParamsComponent,
    DistributionAnalyticsComponent,
    DistributionFormComponent,
    StepSectionSelectComponent,
    DistributionPercentNumberComponent,
    DistributionTableComponent,
    DetailQueryComponent,
    DetailFormComponent,
    PathAnalyticsComponent,
    PathFormComponent,
    IntervalAnalyticsComponent,
    IntervalFormComponent,
    IntervalTableComponent
  ],
  imports: [
    CommonModule,
    SharedModule,
    ExploreModule,
    OverlayModule,
    PortalModule,
    FormModalModule,
    LayoutModule
  ],
  providers: [
    EventFieldsService,
  ]
})
export class ExploreAnalyticsModule {
}
