import { Component, OnInit } from '@angular/core';
import {ActivatedRoute, Router} from "@angular/router";
import {CommonService} from "../../../../core/services/common.service";

@Component({
  selector: 'app-table-fields-manage',
  templateUrl: './table-fields-manage.component.html',
  styleUrls: ['./table-fields-manage.component.less']
})
export class TableFieldsManageComponent implements OnInit {
  activeCate: number;
  constructor(
    private router: Router,
    private activatedRoute: ActivatedRoute,
    private commonService: CommonService
  ) { }

  get tableId() {
    return this.activatedRoute.snapshot.params.tableId;
  }
  ngOnInit(): void {
  }


}
