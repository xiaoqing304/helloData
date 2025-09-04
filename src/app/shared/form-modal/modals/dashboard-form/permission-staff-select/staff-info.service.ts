import { Injectable } from '@angular/core';
import {CommonService} from "../../../../../core/services/common.service";
import {loop} from "../../../../utils/dataTransform";

export interface Staff {
  name: string;
  ldap_name: string;
  email: string;
  [k: string]: any
}
@Injectable()
export class StaffInfoService {

  private department: {[id: number]: string} = {};
  private cache: {[ldap_name: string]: Staff} = {};
  constructor(
    private commonService: CommonService
  ) {
    commonService.getDepartmentTree().subscribe(v => {
      loop(v.tree, (item, parent) => {
        item.dpString = (parent.dpString || parent.name) + '/' + item.name;
        this.department[item.id] = item.dpString;
      })
    })
  }

  setStaff(staff: any) {
    if (staff?.ldap_name) {
      this.cache[staff.ldap_name] = staff
    }
    if (staff?.name) {
      const key = staff?.name
      this.cache[key] = staff
    }
  }

  getStaff(ldapName: string): Staff {
    return this.cache[ldapName] || {name: ldapName, ldap_name: ldapName, email: ''}
  }

  getDepartment(id: number) {
    return this.department[id] || ''
  }

  getStaffDepartment(ldapName: string) {
    return this.getDepartment(this.getStaff(ldapName).department_id);
  }
}
