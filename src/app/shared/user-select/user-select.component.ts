import {ChangeDetectorRef, Component, forwardRef, Input, OnInit, Optional} from '@angular/core';
import {debounceTime, map, switchMap} from "rxjs/operators";
import {of, Subject} from "rxjs";
import {AlarmService} from "../../alarm/alarm.service";
import {NG_VALUE_ACCESSOR} from "@angular/forms";
import {SearchStaff} from "../form-modal/modals/dashboard-form/type";
import {CommonService} from "../../core/services/common.service";
import {loop} from "../utils/dataTransform";
import {StaffInfoService} from "../form-modal/modals/dashboard-form/permission-staff-select/staff-info.service";

@Component({
  selector: 'app-user-select',
  templateUrl: './user-select.component.html',
  styleUrls: ['./user-select.component.css'],
  providers: [{
    provide: NG_VALUE_ACCESSOR,
    useExisting: forwardRef(() => UserSelectComponent),
    multi: true,
  }]
})
export class UserSelectComponent implements OnInit {

  @Input() placeholder = '搜索'
  @Input() mode: 'multiple' | 'default' = 'default';
  @Input() useName = false
  value: string | string[];
  loading = true;
  searchChange$ = new Subject();
  isLoading = false;
  optionList: SearchStaff[] = [];
  valueOption: SearchStaff[] = [];
  dMap: {[k: string]: any} = {};
  selectedMap: {[k: string]: SearchStaff} = {};

  get valueList () {
    return this.value && !Array.isArray(this.value) ? [this.value] : (this.value || []) as string[]
  }

  get allOptions() {
    const valueList = this.valueList.map(i => this.valueOption.find(ii => this.compareWidth(ii, i)))
      .filter(i => i && !this.optionList.some(ii => this.compareWidth(ii, i)));
    return this.optionList.concat(valueList);
  }

  constructor(
    private cdr: ChangeDetectorRef,
    private alarmService: AlarmService,
    private commonService: CommonService,
    @Optional() private staffInfoService: StaffInfoService
  ) {
    commonService.getDepartmentTree().subscribe(v => {
      loop(v.tree, (item, parent) => {
        item.dpString = (parent.dpString || parent.name) + '/' + item.name;
        this.dMap[item.id] = item;
      })
    })
  }

  onChange: (v: any) => void = () => null;
  onTouched: () => void = () => null;

  writeValue(v: string | string[]) {
   this.value = v;
   this.fixList();
  }

  fixList() {
    const value = this.valueList;
    value.forEach(v => {
      if (typeof v === 'string' && !this.optionList.some(i => this.useName ?i.name === v : i.ldap_name === v)) {
        this.getUserDetail(v)
      }
    })
  }

  registerOnChange(fn: (v: any) => void) {
    this.onChange = fn;
  }

  registerOnTouched(fn: () => void) {
    this.onTouched = fn;
  }

  ngOnInit(): void {
    const optionList$ = this.searchChange$
      .asObservable()
      .pipe(debounceTime(300))
      .pipe(switchMap(
        v => v ? this.alarmService.getUsers(<string>v) : of({users: []})
      ));
    optionList$.subscribe(data => {
      this.optionList = data?.users || [];
      this.fixList();
      setTimeout(() => this.isLoading = false, 200)
    });
  }

  getUserDetail(v:string) {
    this.commonService.getUserDetail(v).subscribe(v => v && this.valueOption.push(v))
  }

  compareWidth = (a, b)=> {
    a = typeof a === 'string' ? (this.useName? {name: a} : {ldap_name: a}) : a;
    b = typeof b === 'string' ? (this.useName? {name: b} : {ldap_name: b}) : b;
    return a && b && (this.useName ? a.name === b.name : a.ldap_name === b.ldap_name);
  }

  onSearch(value: string): void {
    this.isLoading = true;
    this.searchChange$.next(value);
  }

  valueChange(value) {
    if (Array.isArray(value)) {
      value.forEach(i => {
        this.useName ? this.selectedMap[i.name] = i : this.selectedMap[i.ldap_name] = i
        this.staffInfoService?.setStaff(i)
      })
    } else{
      if (this.useName) {
        if (value?.name) {
          this.selectedMap[value?.name] = value
          this.staffInfoService?.setStaff(value)
        } 
      }else{
        if (value?.ldap_name) {
          this.selectedMap[value.ldap_name] = value
          this.staffInfoService?.setStaff(value)
        }
      }
    }
    this.onTouched();
    this.onChange(Array.isArray(value)
      ? value.map(i => typeof i === "string" ? i : (this.useName ? i?.name : i.ldap_name))
      : (typeof value === 'string' ? value : (this.useName ? value?.name : value?.ldap_name)));
  }
}
