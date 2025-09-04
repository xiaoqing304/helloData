import {Component, EventEmitter, Input, OnInit, Output} from '@angular/core';
import {CommonService} from "../../../core/services/common.service";
import {InputBoolean} from "ng-zorro-antd";
import {getFieldCategoryColor, getGroupType} from "../options";
import {getDimensionType} from "../../utils/dictionary";
import {FormModalService} from "../../form-modal/form-modal.service";
import {TtI18nBase} from "../../i18n/tt-i18n.base";
import {I18nService} from "../../../core/services/i18n.service";
import {tableFieldCompareWith} from "../../utils/form";
import {TableField} from "../../../interface/base";
import {MetaService} from "../../../core/services/meta.service";
import {forkJoin} from "rxjs";
import {TableInfo} from "../../../interface/database";

@Component({
  selector: 'app-dim-label',
  templateUrl: './dim-label.component.html',
  styleUrls: ['./dim-label.component.less']
})
export class DimLabelComponent extends TtI18nBase implements OnInit {

  private field: TableField;
  @Input() tableInfo: TableInfo;
  @Input() tableId: string;
  @Input() set data(v: TableField) {
    this.field = v;
    if (v && !v.category_type) {
      this.updateInfo();
    }
  } get data() {
    return this.field
  };
  @Input() @InputBoolean() showInfo: boolean;
  @Input() @InputBoolean() disabledEditButton: boolean;
  @Input() @InputBoolean() needDesc: boolean;
  @Input() @InputBoolean() needGroupTag: boolean;
  @Input() @InputBoolean() showPoint: boolean;
  @Input() size: number = 12;

  @Output() onClickInfo = new EventEmitter<Event>()
  constructor(
    private formModalService: FormModalService,
    private commonService: CommonService,
    private metaService: MetaService,
    protected i18nService: I18nService
  ) {
    super(i18nService)
  }

  ngOnInit(): void {
  }

  get isOfficial() {
    return this.data?.official
  }

  get derivedCol(){
    return this.data?.field_type === 'derived_column'
  }

  get fieldType () {
    return getDimensionType(this.data?.field_type)
  }

  get canEdit() {
    return !this.disabledEditButton && ['metric', 'measure', 'compound', 'funnel', 'predefine_filter', 'crowd'].includes(this.fieldType);
  }
  get background() {
    return getFieldCategoryColor(this.data?.category_type, this.tableInfo)
  }
  get groupTag() {
    return getGroupType(this.data, this.tableInfo)
  }
  get alias() {
    return this.data?.alias?.replace(/^\[advanced\]/, '') || ''
  }

  showDetailInfo(ev) {
    ev.stopPropagation();
    switch (this.fieldType) {
      case "funnel":
        this.formModalService.showFunnelModal('Edit', this.data.id).subscribe();
        break;
      case "predefine_filter":
        this.formModalService.showFilterModal(this.data).subscribe();
        break;
      case "crowd":
        this.formModalService.showCrowdModal(this.data).subscribe();
        break;
      case "compound":
      case "measure":
      case "metric":
        this.formModalService.showMetricModal('Edit', {
          id: this.data.id,
          isCompound: this.data.field_type === 'composite_metric'
        }).subscribe();
        break;
    }
  }

  updateInfo() {
    if (this.tableId) {
      forkJoin(
        this.metaService.getTableInfo(this.tableId),
        this.commonService.getDimensionCache({table_id: this.tableId})
      ).subscribe(([tableInfo, v]) => {
        this.tableInfo = tableInfo;
        const data = v.find(i => tableFieldCompareWith(i, this.data))
        if (data) {
          this.field = {...data};
        }
      })
    }
  }
}
