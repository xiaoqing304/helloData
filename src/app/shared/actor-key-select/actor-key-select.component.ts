import {Component, forwardRef, Input, OnInit} from '@angular/core';
import {TTOption} from "../tt-cascader/interface";
import {CommonService} from "../../core/services/common.service";
import {map} from "rxjs/operators";
import {tableFieldCompareWith} from "../utils/form";
import {NG_VALUE_ACCESSOR} from "@angular/forms";
import {TableField} from "../../interface/base";
import {MetaService} from "../../core/services/meta.service";
import {TableInfo} from "../../interface/database";

@Component({
  selector: 'app-actor-key-select',
  templateUrl: './actor-key-select.component.html',
  styleUrls: ['./actor-key-select.component.css'],
  providers: [
    {
      provide: NG_VALUE_ACCESSOR,
      useExisting: forwardRef(() => ActorKeySelectComponent),
      multi: true
    }
  ]
})
export class ActorKeySelectComponent implements OnInit {

  private tableId: number;
  tableInfo: TableInfo;
  value: any;
  content: TableField;
  options: TTOption[] = [];

  @Input() set table (id: number) {
    if (this.tableId !== id) {
      this.fetchFields(id)
    }
    this.tableId = id
  };
  constructor(
    private metaService: MetaService,
    private cms: CommonService
  ) { }


  onChange = (value: any) => {}
  onTouched = () => {}

  writeValue(value: any): void {
    this.value = value;
    this.valueFix();
  }

  registerOnChange(fn: (value: any) => void): void {
    this.onChange = fn;
  }

  registerOnTouched(fn: () => void): void {
    this.onTouched = fn;
  }

  ngOnInit(): void {
  }

  valueFix() {
    if (this.value && typeof this.value !== 'object') {
      const item = this.options.find(i => i.value.id === this.value)
      if (item) {
        this.value = item.value;
      }
    }
  }

  fetchFields(id) {
    this.metaService.getTableInfo(id).subscribe(v => this.tableInfo = v);
    this.cms.getDimensionCache({table_id: String(id)})
      .pipe(map(v =>  v.filter(i => i.actor_key)))
      .subscribe(v => {
        this.options = v.map(i => ({label: i.alias, value: i}))
        this.valueFix();
      })
  }

  compareWith(a: TableField, b: TableField) {
    return tableFieldCompareWith(a, b)
  }

  valueChange(v) {
    this.value = v;
    this.onChange(v.id)
  }

}
