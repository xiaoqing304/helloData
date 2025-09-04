import {NgModule} from '@angular/core';
import {NgZorroAntdModule} from 'ng-zorro-antd';

import {RouterModule} from '@angular/router';
import {CommonModule} from '@angular/common';
import {FormsModule, ReactiveFormsModule} from '@angular/forms';
import {TimePickerComponent} from './time-picker/time-picker.component';
import {ScrollingModule} from '@angular/cdk/scrolling'
import {DragDropModule} from '@angular/cdk/drag-drop'
import {VirtualListSelectModule} from "./virtual-list-select/virtual-list-select.module";
import {MeasureFormGroupComponent} from './measure-form-group/measure-form-group.component';
import {FiltersFormArrayComponent} from './filters-form-array/filters-form-array.component';
import {DragTabComponent} from './drag-tab/drag-tab.component';
import {CustomProgressComponent} from './custom-progress/custom-progress.component';
import {DimensionSelectComponent} from './dimension-select/dimension-select.component';
import {DragListComponent} from './drag-list/drag-list.component';
import {GuideTipDirective} from './guide-tip/guide-tip.directive';
import {GuideTipContainerComponent} from './guide-tip/guide-tip-container/guide-tip-container.component';
import {PortalModule} from "@angular/cdk/portal";
import {PathComponent} from "../routes/analysis/path/path.component";
import {UserSelectComponent} from './user-select/user-select.component';
import {TtCascaderComponent} from './tt-cascader/tt-cascader.component';
import {TtOptionListComponent} from './tt-cascader/tt-option-list/tt-option-list.component';
import {OverlayContainer, OverlayModule} from "@angular/cdk/overlay";
import {DimsCascaderComponent} from './dims-cascader/dims-cascader.component';
import {TransformFilterSelectComponent} from './transform-filter-select/transform-filter-select.component';
import {FilterValuesSelectComponent} from './transform-filter-select/filter-values-select/filter-values-select.component';
import {CustomOverlayContainer} from "./CustomOverlayContainer";
import {TtI18nDirective} from "./i18n/tt-i18n.directive";
import {TtSelectComponent} from "./tt-select/tt-select.component";
import {TtSelectOptionListComponent} from "./tt-select/tt-option-list/tt-option-list.component";
import { DimLabelComponent } from './dims-cascader/dim-label/dim-label.component';
import { TtSingleSelectComponent } from './tt-single-select/tt-single-select.component';
import {DashbordModalComponent} from "./dashbord-modal/dashbord-modal.component";
import { FilterLogicalGroupComponent } from './filter-logical-group/filter-logical-group.component';
import { AndOrSwitchComponent } from './filter-logical-group/and-or-switch/and-or-switch.component';
import { TimeOverridePickerComponent } from './time-override-picker/time-override-picker.component';
import { CalendarComponent } from './time-override-picker/calendar/calendar.component';
import { DatePickControlComponent } from './time-override-picker/date-pick-control/date-pick-control.component';
import { DatePickOverlayComponent } from './time-override-picker/date-pick-overlay/date-pick-overlay.component';
import { TimePickControlComponent } from './time-override-picker/time-pick-control/time-pick-control.component';
import { CommonTableComponent } from './common-table/common-table.component';
import { IconButtonsComponent } from './icon-buttons/icon-buttons.component';
import {TtChartModule} from "./tt-chart/tt-chart.module";
import { ExploreChartComponent } from './explore-chart/explore-chart.component';
import { ChartTableComponent } from './explore-chart/chart-table/chart-table.component';
import { NumberCardComponent } from './explore-chart/number-card/number-card.component';
import { RetentionMatrixComponent } from './explore-chart/retention-matrix/retention-matrix.component';
import { OfficialTagComponent } from './dims-cascader/official-tag/official-tag.component';
import { CategoryTagComponent } from './category-tag/category-tag.component';
import { FoxLoadingComponent } from './fox-loading/fox-loading.component';
import { TimeCompareSelectComponent } from './time-compare-select/time-compare-select.component';
import {ChartItemComponent} from "./chart-item/chart-item.component";
import { DashboardTransferComponent } from './dashboard-transfer/dashboard-transfer.component';
import { DashboardTransferListComponent } from './dashboard-transfer/dashboard-transfer-list/dashboard-transfer-list.component';
import { TransferListViewComponent } from './dashboard-transfer/dashboard-transfer-list/transfer-list-view/transfer-list-view.component';
import { UltimateFilterComponent } from './ultimate-filter/ultimate-filter.component';
import {DragModule} from "./drag/drag.module";
import { TableSelectComponent } from './table-select/table-select.component';
import { ColorPickerComponent } from './color-picker/color-picker.component';
import {ColorPickerModule} from "ngx-color-picker";
import { TopPathListComponent } from './explore-chart/top-path-list/top-path-list.component';
import { StaffSelectComponent } from './staff-select/staff-select.component';
import { QrCodeComponent } from './qr-code/qr-code.component';
import { ImageComponent } from './image/image.component';
import { EventTrendComponent } from './event-trend/event-trend.component';
import { ImageUploadComponent } from './image-upload/image-upload.component';
import { ValueFormatConfigComponent } from './value-format-config/value-format-config.component';
import { PreviewFilterSelectComponent } from './preview-filter-select/preview-filter-select.component';
import {EventInfoComponent} from "./event-info/event-info.component";
import { PopFilterSelectComponent } from './pop-filter-select/pop-filter-select.component';
import { FilterTagComponent } from './pop-filter-select/filter-tag/filter-tag.component';
import { PopFilterFormDirective } from './pop-filter-select/pop-filter-form.directive';
import { PopSelectComponent } from './pop-select/pop-select.component';
import { PopSelectDirective } from './pop-select/pop-select.directive';
import {ActorKeySelectComponent} from "./actor-key-select/actor-key-select.component";
import { ChartStyleSettingComponent } from './explore-chart/chart-style-setting/chart-style-setting.component';
import { CurrentAppInfoComponent } from './current-app-info/current-app-info.component';
import { ChangeTabComponent } from './change-tab/change-tab.component';


@NgModule({
  declarations: [
    TimePickerComponent,
    MeasureFormGroupComponent, FiltersFormArrayComponent,
    DragTabComponent, CustomProgressComponent,
    DimensionSelectComponent, DragListComponent,
    GuideTipDirective, GuideTipContainerComponent,
    UserSelectComponent, TtCascaderComponent,
    TtOptionListComponent, DimsCascaderComponent,
    TransformFilterSelectComponent, FilterValuesSelectComponent,
    TtI18nDirective, TtSelectComponent, TtSelectOptionListComponent,
    DimLabelComponent, TtSingleSelectComponent, DashbordModalComponent, FilterLogicalGroupComponent, AndOrSwitchComponent, TimeOverridePickerComponent, CalendarComponent, DatePickControlComponent, DatePickOverlayComponent, TimePickControlComponent, CommonTableComponent, IconButtonsComponent,
    ExploreChartComponent, ChartTableComponent, NumberCardComponent, RetentionMatrixComponent, OfficialTagComponent, CategoryTagComponent, FoxLoadingComponent, TimeCompareSelectComponent,
    ChartItemComponent,
    DashboardTransferComponent,
    DashboardTransferListComponent,
    TransferListViewComponent,
    UltimateFilterComponent,
    TableSelectComponent,
    ColorPickerComponent,
    TopPathListComponent,
    StaffSelectComponent,
    QrCodeComponent,
    ImageComponent,
    EventTrendComponent,
    ImageUploadComponent,
    ValueFormatConfigComponent,
    PreviewFilterSelectComponent,
    EventInfoComponent,
    PopFilterSelectComponent,
    FilterTagComponent,
    PopFilterFormDirective,
    PopSelectComponent,
    PopSelectDirective,
    ActorKeySelectComponent,
    ChartStyleSettingComponent,
    CurrentAppInfoComponent,
    ChangeTabComponent
  ],
  imports: [
    DragModule,
    CommonModule,
    FormsModule,
    RouterModule,
    NgZorroAntdModule,
    FormsModule,
    // date-picker
    ReactiveFormsModule,
    ScrollingModule,
    VirtualListSelectModule,
    DragDropModule,
    PortalModule,
    OverlayModule,
    TtChartModule,
    ColorPickerModule
  ],
  exports: [
    CommonModule,
    FormsModule,
    RouterModule,
    NgZorroAntdModule,
    FormsModule,
    ReactiveFormsModule,
    TimePickerComponent,
    ScrollingModule,
    VirtualListSelectModule,
    MeasureFormGroupComponent,
    FiltersFormArrayComponent,
    DragTabComponent,
    DragDropModule,
    CustomProgressComponent,
    DimensionSelectComponent,
    DragListComponent,
    UserSelectComponent,
    GuideTipDirective,
    TtCascaderComponent,
    TtSelectComponent,
    DimsCascaderComponent,
    TransformFilterSelectComponent,
    TtI18nDirective,
    DimLabelComponent,
    TtSingleSelectComponent,
    DashbordModalComponent,
    FilterValuesSelectComponent,
    FilterLogicalGroupComponent,
    AndOrSwitchComponent,
    TimeOverridePickerComponent,
    CommonTableComponent,
    IconButtonsComponent,
    TtChartModule,
    ExploreChartComponent,
    OfficialTagComponent,
    CategoryTagComponent,
    FoxLoadingComponent,
    TimeCompareSelectComponent,
    ChartItemComponent,
    DashboardTransferComponent,
    UltimateFilterComponent,
    DragModule,
    TableSelectComponent,
    StaffSelectComponent,
    ColorPickerComponent,
    QrCodeComponent,
    ImageComponent,
    TtOptionListComponent,
    EventTrendComponent,
    ImageUploadComponent,
    ValueFormatConfigComponent,
    EventInfoComponent,
    PreviewFilterSelectComponent,
    FilterTagComponent,
    PopFilterFormDirective,
    PopSelectDirective,
    ActorKeySelectComponent,
    CurrentAppInfoComponent,
    ChangeTabComponent 
  ],
  providers: [
    {provide: OverlayContainer, useClass: CustomOverlayContainer}
  ],
  entryComponents: [GuideTipContainerComponent, PathComponent, TtOptionListComponent]
})
export class SharedModule {
}
