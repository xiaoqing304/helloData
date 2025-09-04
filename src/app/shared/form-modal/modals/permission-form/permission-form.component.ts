import {Component, Input, OnChanges, OnDestroy, OnInit, SimpleChanges} from '@angular/core';
import {DashboardPermission, PermissionName} from "../dashboard-form/type";
import {FormBuilder, Validators} from "@angular/forms";
import {DashboardService} from "../../../../core/services/dashboard.service";

@Component({
  selector: 'app-permission-form',
  templateUrl: './permission-form.component.html',
  styleUrls: ['./permission-form.component.less']
})
export class PermissionFormComponent implements OnInit, OnChanges {
  permissions = Object.keys(PermissionName).filter(i => i !== 'maintainer').map(key => ({key, name: PermissionName[key]}))

  DashboardPermission = DashboardPermission;
  form = this.fb.group({
    defaultPermission: [DashboardPermission.deny],
    staffPermissions: []
  })

  @Input() dashboardId: string;
  constructor(
    private fb: FormBuilder,
    private dashboardService: DashboardService
  ) { }

  ngOnInit(): void {
    this.getPermission();
  }

  ngOnChanges(changes: SimpleChanges) {
    if (changes.hasOwnProperty('dashboardId')) {
      this.getPermission();
    }
  }

  getPermission() {
    if (this.dashboardId) {
      this.dashboardService.getDashboardPermissions(this.dashboardId).subscribe(v => {
        this.form.patchValue({
          defaultPermission: v.default_priv_type,
          staffPermissions: v.items || []
        })
      })
    }
  }

  save() {
    const formValue = this.form.getRawValue();
    return this.dashboardService.setDashboardPermission(this.dashboardId, formValue.staffPermissions, formValue.defaultPermission)
  }

}
