import {Component, EventEmitter, Input, OnInit, Output} from '@angular/core';
import {FormBuilder, FormControl, FormGroup, Validators} from "@angular/forms";
import {TTOption} from "../../../../../../shared/tt-cascader/interface";
import {tableFieldCompareWith} from "../../../../../../shared/utils/form";
import {getDimensionType, getMeasureFuncDict} from "../../../../../../shared/utils/dictionary";
import {isNumberType} from "../../../../../../shared/utils/unit";
import {getGroupType} from "../../../../../../shared/dims-cascader/options";
import {TableField} from "../../../../../../interface/base";
import {TableInfo} from "../../../../../../interface/database";
import {MetaService} from "../../../../../../core/services/meta.service";

@Component({
  selector: 'app-measure-select',
  templateUrl: './measure-select.component.html',
  styleUrls: ['./measure-select.component.less']
})
export class MeasureSelectComponent implements OnInit {
  options: TTOption[] = [];
  private originList: TableField[] = [];
  tableInfo: TableInfo;
  @Input() tableId;
  @Input() disableDim: boolean;
  @Input() filterRules: (item: TableField, position: 'DIM' | 'FUNC') => boolean = () => true;
  @Input() group: FormGroup;
  @Input() formGroup: FormGroup;

  @Input() set measureList(v: TableField[]) {
    this.originList = v || [];
    this.updateOptions();
  };
  constructor(
    private fb: FormBuilder,
    private metaService: MetaService,
  ) {
  }
  inputFilter = (v: TableField): boolean => {
    return typeof this.filterRules === 'function' ? this.filterRules(v, 'DIM') : true
  }

  filterFn = (v: TableField) => true;

  ngOnInit(): void {
    let percent = this.formGroup.get('percent_num');
    if (!percent) {
      percent = this.fb.control(0, (control: FormControl) => {
        const func = control.parent?.get('func')?.value;
        if (func?.type === 'func' && func.name === 'percentile') {
          return Validators.required(control);
        } else {
          return null;
        }
      });
      percent.setParent(this.formGroup);
      this.formGroup.setControl('percent_num', percent);
    }
  }

  get showDimSelect() {
    return this.formGroup.get('func')?.value?.type === 'func' &&
      this.formGroup.get('func')?.value.name !== 'count'
  }

  get showPercentInput() {
    const func = this.formGroup.get('func')?.value;
    return func?.type === 'func' && func?.name === 'percentile';
  }

  updateOptions() {
    this.metaService.getTableInfo(this.tableId).subscribe(table => {
      this.tableInfo = table;
      this.options = this.originList
        .filter(i => this.filterRules(i, 'FUNC'))
        .map(i => ({
          label: i.alias,
          hide: i.deleted,
          value: {
            groupTag: getGroupType(i, table),
            ...i
          }
        }))
      const value = this.formGroup.get('func').value;
      if (value?.type !== 'func' && !value.category_type) {
        const v = this.originList.find(i => this.compareWith(i, value))
        if (v) {
          this.formGroup.get('func').setValue(v)
        }
      }
    })
  }

  compareWith(a: TableField, b: TableField) {
    return tableFieldCompareWith(a, b)
  }

  onMeasureFuncChange() {
    const value = this.formGroup.get('func').value;
    switch (value?.name) {
      case getMeasureFuncDict()['Count Unique']:
        setTimeout(() => {
          this.filterFn = x => !x.time_key && ['derived_column', 'original_column', 'lookup_column'].includes(x?.field_type) || ['funnel', 'metric'].includes(getDimensionType(x.field_type));
          /** 当选择count_distince函数时，dim填充actor_key */
          if (!this.formGroup.get('dim').value) {
            this.formGroup.get('dim').setValue(this.group.get('drill_state.actor_key').value);
          }
        }, 0);
        break;
      case getMeasureFuncDict()['Count Events']:
        this.filterFn = x => ['derived_column', 'original_column', 'lookup_column'].includes(x?.field_type);
        this.formGroup.get('dim').setValue(null);
        break
      case 'sum':
      case 'percentile':
      case 'avg':
      case 'min':
      case 'max':
        this.filterFn = i => (i.aggregable && isNumberType(i.data_type)) || ['funnel', 'metric'].includes(getDimensionType(i.field_type));
        break
      default:
        this.filterFn = i => ['derived_column', 'original_column', 'lookup_column'].includes(i?.field_type);
    }
  }
}
