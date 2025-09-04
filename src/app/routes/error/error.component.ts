import { Component, OnInit } from '@angular/core';
import {CommonService} from "../../core/services/common.service";
import {Router} from "@angular/router";

@Component({
  selector: 'app-error',
  templateUrl: './error.component.html',
  styleUrls: ['./error.component.less']
})
export class ErrorComponent implements OnInit {

  constructor(
    private router: Router,
    private commonService: CommonService
  ) {
    this.commonService.getUserInfoCache().subscribe(v => {
      if (v) {
        this.router.navigate(['/'], {replaceUrl: true})
      }
    })
  }

  ngOnInit(): void {
  }

}
