import {Component, forwardRef, OnInit, ViewChild} from '@angular/core';
import {DashboardPermission, PermissionName, StaffPermission} from "../type";
import {NG_VALUE_ACCESSOR} from "@angular/forms";
import {StaffSelectComponent} from "../../../../staff-select/staff-select.component";
import {CdkVirtualScrollViewport} from "@angular/cdk/scrolling";
import {StaffInfoService} from "./staff-info.service";

@Component({
  selector: 'app-permission-staff-select',
  templateUrl: './permission-staff-select.component.html',
  styleUrls: ['./permission-staff-select.component.less'],
  providers: [
    {
      provide: NG_VALUE_ACCESSOR,
      useExisting: forwardRef(() => PermissionStaffSelectComponent),
      multi: true,
    },
    StaffInfoService
  ]
})
export class PermissionStaffSelectComponent implements OnInit {

  value: StaffPermission[] = [];
  filterString: string;
  visible: boolean;
  filterList: StaffPermission[] = [];
  addUsers: string[] = [];
  defaultPermission: DashboardPermission = DashboardPermission.guest;
  defaultTime: Date;
  DashboardPermission = DashboardPermission;
  permissions = Object.keys(PermissionName).map(key => ({key, name: PermissionName[key]}))


  @ViewChild(StaffSelectComponent, {static: false}) staffSelect: StaffSelectComponent;
  @ViewChild(CdkVirtualScrollViewport, {static: false}) scrollView: CdkVirtualScrollViewport;

  constructor(
    public staffInfoService: StaffInfoService
  ) {
  }

  onChange: (v: any) => void = () => null;
  onTouched: () => void = () => null;

  writeValue(v: StaffPermission[]) {
    this.value = v || [];
    this.filter();
  }

  registerOnChange(fn: (v: StaffPermission[]) => void) {
    this.onChange = fn;
  }

  registerOnTouched(fn: () => void) {
    this.onTouched = fn;
  }

  ngOnInit(): void {
  }

  filter() {
    const f = this.filterString?.trim() || '';
    this.filterList = this.value.filter(i => i.username.includes(f));
    setTimeout(() => this.scrollView.checkViewportSize())
  }

  remove(item) {
    this.value.splice(this.value.indexOf(item), 1);
    this.filter();
    this.onChange(this.value);
  }

  itemChange() {
    this.onChange(this.value);
  }

  showAddModel() {
    this.visible = true;
    this.addUsers = [];
    this.staffSelect.tempSelected = [];
  }

  add() {
    this.addUsers.forEach(v => {
      const item = this.value.find(i => i.username === v);
      if (item) {
        item.priv_type = this.defaultPermission;
        item.expire_time = this.defaultTime;
      } else {
        this.value.push({username: v, priv_type: this.defaultPermission, expire_time: this.defaultTime})
      }
    });
    this.visible = false;
    this.filter();
    this.onChange(this.value);
  }
}
