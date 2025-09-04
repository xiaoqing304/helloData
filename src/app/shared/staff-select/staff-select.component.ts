import {Component, forwardRef, OnInit, Optional, QueryList, ViewChildren} from '@angular/core';
import {ControlValueAccessor, NG_VALUE_ACCESSOR} from "@angular/forms";
import {CommonService} from "../../core/services/common.service";
import {map, tap} from "rxjs/operators";
import {CdkVirtualScrollViewport} from "@angular/cdk/scrolling";
import {MemberStaff} from "../form-modal/modals/dashboard-form/type";
import {StaffInfoService} from "../form-modal/modals/dashboard-form/permission-staff-select/staff-info.service";

interface StaffInfo {
  type: 'Department' | 'Staff';
  name: string;
  description?: string;
  id: string;
  children: StaffInfo[]
}

@Component({
  selector: 'app-staff-select',
  templateUrl: './staff-select.component.html',
  styleUrls: ['./staff-select.component.less'],
  providers: [{
    provide: NG_VALUE_ACCESSOR,
    useExisting: forwardRef(() => StaffSelectComponent),
    multi: true,
  }]
})
export class StaffSelectComponent implements OnInit, ControlValueAccessor {

  value: string[] = [];
  tempSelected: any[] = [];
  tree: StaffInfo;
  location: StaffInfo[] = [];
  depMap: {[k: string]: StaffInfo} = {};
  userMap: {[lname: string]: MemberStaff} = {};
  filterValue: string[] = [];
  filterString = '';
  searchSelect = '';

  @ViewChildren(CdkVirtualScrollViewport) scrollView: QueryList<CdkVirtualScrollViewport>;
  constructor(
    private commonService: CommonService,
    @Optional() private staffInfoService: StaffInfoService
  ) { }

  ngOnInit(): void {
    this.getDepartments();
  }

  onChange: (v: any) => void = () => null;
  onTouched: () => void = () => null;

  writeValue(v: string[]) {
    this.value = v || [];
    this.filter();
  }

  registerOnChange(fn: (v: string[]) => void) {
    this.onChange = fn;
  }

  registerOnTouched(fn: () => void) {
    this.onTouched = fn;
  }
  get current(): StaffInfo {
    return this.location[this.location.length - 1];
  };
  get showSelectAll(): boolean {
    return this.current?.children?.length && this.current.children.every(i => i.type === 'Staff')
  }
  selectAll() {
    this.value = Array.from(new Set(this.value.concat(this.current.children.map(i => i.id))))
    this.filter();
    this.onChange(this.value);
  }
  selectReverse() {
    this.current.children.forEach(i => {
      const idx = this.value.indexOf(i.id);
      if (idx >= 0) {
        this.value.splice(idx, 1)
      } else {
        this.value.push(i.id)
      }
    })
    this.value = Array.from(new Set(this.value))
    this.filter();
    this.onChange(this.value);
  }

  checked(item: StaffInfo) {
    return this.tempSelected.includes(item.id) || this.value.includes(item.id);
  }
  clear() {
    this.value = [];
    this.filter();
    this.onChange(this.value);
  }
  filter() {
    const f = this.filterString?.trim() || ''
    setTimeout(() => this.scrollView.toArray().forEach(i => i.checkViewportSize()))
    this.filterValue = this.value?.filter(i => i?.includes(f));
  }
  onSearch(v) {
    console.log(v)
    this.value = Array.from(new Set(this.value.concat(v)));
    this.filter();
    this.onChange(this.value)
    this.searchSelect = '';
  }

  selectItem(item: StaffInfo) {
    if (item.type === 'Staff') {
      toggleInList(this.value, item.id);
      this.value = [...this.value];
      this.tempSelected = [...this.tempSelected];
      this.filter();
      this.onChange(this.value)
    } else {
      const idx = toggleInList(this.tempSelected, item.id);
      loop(item, (i) => {
        if (item.type === 'Staff') return
        if (idx >= 0) {
          this.tempSelected = this.tempSelected.filter(ii => i.id !== ii)
        } else {
          this.tempSelected.push((i.id))
        }
      })
      this.tempSelected = Array.from(new Set(this.tempSelected));
      this.getStaffs(item.id).subscribe(v => {
        if (idx >= 0) {
          this.value = this.value.filter(i => !v.some(ii => ii.ldap_name === i))
        } else {
          this.value = Array.from(new Set(this.value.concat(v.map(i => i.ldap_name))))
        }
        this.filter();
        this.onChange(this.value)
      })
    }
  }

  nextDepart(item: StaffInfo) {
    this.location.push(item);
    if (!item.children?.length) {
      this.getStaffs(item.id).subscribe()
    }
  }

  getStaffs(id: string) {
    return this.commonService.getStaffs(id).pipe(tap(v => {
      if (!this.depMap[id].children?.length) {
        this.depMap[id].children = v.map(i => {
          this.userMap[i.ldap_name] = i;
          this.staffInfoService?.setStaff({...i, department_id: id})
          return {
            type: 'Staff', name: i.name, description: i.email, id: i.ldap_name, children: []
          } as StaffInfo
        })
      }
    }))
  }

  getDepartments() {
    this.commonService.getDepartmentTree().subscribe(v => {
      const tree = v.tree as StaffInfo;
      tree.type = 'Department';
      const depMap: {[k: string]: StaffInfo} = {[tree.id]: tree};
      loop(tree, (i, p) => {
        i.type = 'Department';
        depMap[i.id] = i;
      });
      this.tree = tree;
      this.depMap = depMap;
      this.location = v.location.map(i => depMap[i]);
      this.getStaffs(v.location.pop()).subscribe(() => {
        this.scrollView.toArray().forEach(i => i.checkViewportSize())
      })
    })
  }

  remove(v) {
    this.value.splice(this.value.indexOf(v), 1);
    this.filter();
    this.onChange(this.value = [...this.value])
  }
}

function loop<T extends object>(item: T, cb: (i: T, parent?: T) => any) {
  if (item.hasOwnProperty('children')) {
    // @ts-ignore
    (item.children as T[]).forEach(i => {
      cb(i, item);
      loop(i, cb);
    })
  }
}

function toggleInList<T>(list: T[], val: T): number {
  const idx = list.indexOf(val)
  if (idx >= 0) {
    list.splice(idx, 1);
  } else {
    list.push(val)
  }
  return idx
}
