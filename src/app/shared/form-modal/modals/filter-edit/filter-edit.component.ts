import {Component, Input, OnChanges, OnInit, SimpleChanges} from '@angular/core';
import {FormArray, FormBuilder, FormControl, FormGroup, Validators} from "@angular/forms";
import {addFilterForm, createFilterForm, patchFilterForm, validateForm} from "../../../utils/form";
import {CommonService} from "../../../../core/services/common.service";
import {FilterService} from "../../../../core/services/filter.service";
import {distinctUntilChanged, map, shareReplay} from "rxjs/operators";
import {NzMessageService} from "ng-zorro-antd";
import {TtI18nBase} from "../../../i18n/tt-i18n.base";
import {I18nService} from "../../../../core/services/i18n.service";
import {FilterMode} from "../../../../interface/base";

@Component({
  selector: 'app-filter-edit',
  templateUrl: './filter-edit.component.html',
  styleUrls: ['./filter-edit.component.css']
})
export class FilterEditComponent extends TtI18nBase implements OnInit, OnChanges {

  formGroup: FormGroup;
  loading = true;
  filters$ = this.filterService.getFilterList().pipe(shareReplay(1));
  dataset$ = this.commonService.getDatasetCache();
  filtersName: string[] = [];
  disableClear = false;
  curName: string;
  @Input() id: number;
  @Input() tableId: number;
  @Input() isCopy: boolean;
  filterMode = FilterMode.CustomFilter

  constructor(
    private fb: FormBuilder,
    private filterService: FilterService,
    private commonService: CommonService,
    private nzMessageService: NzMessageService,
    protected i18nService: I18nService
  ) {
    super(i18nService)
  }

  ngOnInit(): void {
    this.initForm();  
  }

  ngOnChanges(changes: SimpleChanges) {
    if (changes.hasOwnProperty('id')) {
      this.initForm()
    }
  }

  get filterArray() {
    return this.formGroup?.get('filter.child_filters') as FormArray;
  }

  initForm() {
    if (this.tableId) {
      this.commonService.getDatasetCache().subscribe(list => {
        const table = list.find(i => i.id === this.tableId);
        if (table) {
          this.formGroup?.patchValue({
            table: {
              "id": table.id,
              "type": table.type,
              "alias": table.alias
            }
          })
          this.formGroup?.get('table').disable()
        }
      })
    }
    this.formGroup = this.fb.group({
      name: ['', Validators.required, (control: FormControl) =>
        this.filters$.pipe(map(list =>
          list.some(i => this.id !== i.id && i.name === control.value?.trim() && i.table_id === control.parent?.get('table')?.value?.id)
          ? {duplicated: true} : null
        ))
      ],
      table: [{
        "id": 10,
        "type": "Hive",
        "alias": "FusionEventLog"
      }, Validators.required],
      description: [''],
      filter: this.fb.group({
        type: ['logical', Validators.required],
        operator: ['and', Validators.required],
        child_filters: this.fb.array([
          createFilterForm(this.fb)
        ]),
      })
    })
    this.formGroup.get('table').valueChanges
      .pipe(distinctUntilChanged(this.tableCompareWidth))
      .subscribe(v => {
        if (this.disableClear) {
          return;
        }
        console.log("Table Change")
        const filters = this.formGroup.get('filter.child_filters') as FormArray;
        while (filters.length) {
          filters.removeAt(0);
        }
        addFilterForm(this.fb, filters);
      })
    if (this.id) {
      this.getFilterDetail()
    } else {
      this.loading = false;
    }
  }

  getFilterDetail() {
    this.loading = true;
    this.filterService.getFilterDetail(this.id)
      .subscribe(v => {
        this.disableClear = true;
        const {name, ...others} = v;
        this.curName = this.isCopy ? '' : name;
        this.formGroup.patchValue(this.isCopy ? others : v);
        patchFilterForm(this.fb, this.filterArray, v.filter.child_filters)
        setTimeout(() => {
          this.formGroup.patchValue(this.isCopy ? others : v);
          this.loading = false;
          this.disableClear = false;
        })
      })
  }

  tableCompareWidth(a, b) {
    return a?.id === b?.id
  }

  addFilterForm() {
    addFilterForm(this.fb, this.filterArray)
  }
  removeFilterForm(i: number) {
    this.filterArray.removeAt(i)
  }

  submit(callback?: (res: any) => void) {
    validateForm(this.formGroup).subscribe(v => {
      if (!v) {
        callback && callback(false)
        return;
      }
      const formData = this.formGroup.getRawValue();
      const req = this.id && !this.isCopy ? this.filterService.updateFilter({id: this.id, ...formData}) :
        this.filterService.createFilter(formData);
      req.subscribe(res => {
        if (res) {
          this.nzMessageService.success(this.id && !this.isCopy? '修改成功' : '创建成功')
        }
        callback && callback(res);
      })
    })
  }

}
