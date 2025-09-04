import {AfterViewInit, Component, EventEmitter, forwardRef, HostBinding, Input, OnInit, Output} from '@angular/core';
import {NG_VALUE_ACCESSOR} from "@angular/forms";
import {getDimensionType} from "../../utils/dictionary";
import {InputBoolean} from 'ng-zorro-antd'
import {CommonService} from "../../../core/services/common.service";
import {of, Subject} from "rxjs";
import {distinctUntilChanged, map, mergeMap, takeWhile, tap} from "rxjs/operators";
import {CrowdService} from "../../../core/services/crowd.service";
import {fixField} from "../../utils/form";
import {TtSelectOption} from "../../tt-select/interface";
import {TableField} from "../../../interface/base";
import {FormModalService} from "../../form-modal/form-modal.service";
import {ExploreService} from "../../../core/services/explore.service";
import {CohortService} from "../../../core/services/cohort.service";
import {DeviceService} from "../../../core/services/device.service";

interface ValueOption {
  alias: string | number;
  id: string | number;
  [k: string]: any;
}

@Component({
  selector: 'app-filter-values-select',
  templateUrl: './filter-values-select.component.html',
  styleUrls: ['./filter-values-select.component.less'],
  providers: [
    {
      provide: NG_VALUE_ACCESSOR,
      useExisting: forwardRef(() => FilterValuesSelectComponent),
      multi: true
    }
  ]
})
export class FilterValuesSelectComponent implements OnInit {

  private dimValue: TableField;
  private opValue: string;
  private table: number;

  values: string[] = [];
  value: string;
  fieldValuesChange = new Subject<{tableId: string | number, columnId: string | number, operator: string}>();
  options: TtSelectOption[] = [];
  disabledCustomInput = false;

  @Input() abExperimentId: number;
  @Input() @InputBoolean() multi: boolean;
  @Input() @InputBoolean() needNullValue: boolean;
  @Input() placeholder: string;
  @Input() separators: string[] = [];
  @Input() set operator(val) {
    this.opValue = val
    this.triggerFetchValue();
  }
  @Input() set tableId (v) {
    this.table = v;
    this.triggerFetchValue();
  };
  @Input() set dims(val) {
    fixField(val);
    this.dimValue = val
    this.triggerFetchValue();
  };

  @Output() openChange = new EventEmitter<boolean>()
  @HostBinding('class.is-mobile') get isMobile () {
    return this.deviceService.isMobile
  }
  constructor(
    private deviceService: DeviceService,
    private commonService: CommonService,
    private cohortService: CohortService,
    private exploreService: ExploreService,
    private formModalService: FormModalService,
    private crowdService: CrowdService
  ) {
    this.fieldValuesChange
      .pipe(
        distinctUntilChanged((a, b) => a && b && a.tableId === b.tableId
          && a.columnId === b.columnId && a.operator === b.operator),
      ).subscribe(v => {
      this.disabledCustomInput = false;
      if (v.tableId && v.columnId && v.operator) {
          switch (this.opValue) {
            case 'in_cohort':
            case 'not_in_cohort':
              this.disabledCustomInput = true
              this.getCohort();
              break;
            case 'in_crowd':
            case 'not_in_crowd':
              this.disabledCustomInput = true
              this.getCrowd();
              break;
            default:
              if (this.isColumn) {
                this.getFieldValues();
              } else {
                this.options = []
              }
          }
        } else {
          this.options = []
        }
    })
  }
  onChange = (value: string[]) => {}
  onTouched = () => {}

  writeValue(values: string[]): void {
    this.values = values || [];
    this.value = values?.[0] || null;
  }

  registerOnChange(fn: (value: string[]) => void): void {
    this.onChange = fn;
  }

  registerOnTouched(fn: () => void): void {
    this.onTouched = fn;
  }
  ngOnInit(): void {
  }

  get maxCount() {
    return this.multi ? Infinity : 1;
  }

  get isColumn() {
    return ['original_column', 'lookup_column','derived_column'].includes(this.dimValue?.field_type);
  }

  triggerFetchValue() {
    this.fieldValuesChange.next({
      columnId: this.dimValue?.id,
      tableId: this.table,
      operator: this.opValue
    })
  }

  getFieldValues() {
    this.commonService.getFieldValueCache(this.table, this.dimValue.id)
      .pipe(mergeMap(list => this.dimValue.alias === 'ab_info' && this.abExperimentId ?
        this.exploreService.getAbInfoList(this.abExperimentId)
        : of(list)))
      .subscribe((v: any[]) => {
        this.options = v.map(i => ({label: i.value, value: i.value, desc: i.desc || i.description}));
        this.addNullValue()
    })
  }
  getCohort() {
    this.cohortService.listCohorts({ fetch_all: 1 }, true).subscribe(v => {
      this.options = v.filter(i => i.table_id === this.table).map(i => ({label: i.name, value: i.id, desc: i.description, isCohort: true}))
      this.addNullValue();
    })
  }
  getCrowd() {
    this.crowdService.getCrowdListCache().subscribe((v = []) => {
      // @ts-ignore
      this.options = v.map(i => ({label: i.name, value: i.id, isCrowd: true}))
      this.addNullValue();
    })
  }
  addNullValue() {
    if (this.needNullValue) {
      this.options.push({label: '*null*', value: '*null*'}, {label: '*empty*', value: '*empty*'})
    }
  }

  valueChange() {
    this.onChange(this.values)
    this.onTouched();
  }

  filterLabelFunc (item) {
    return item.label + ' ' + (item.desc || '')
  }

  getDimensionType(x) {
    return getDimensionType(x.field_type);
  }

  openChangeHandler(v) {
    this.openChange.emit(v)
  }

  showCohort(id) {
    this.formModalService.showCohortModal({id}).subscribe()
  }
  showCrowd(id) {
    this.formModalService.showCrowdModal({id}).subscribe()
  }
}
