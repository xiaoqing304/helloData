import {Component, Input, OnInit} from '@angular/core';
import {Cohort} from "../cohort";
import {InputBoolean} from "ng-zorro-antd";
import {CohortTimeType} from "../../../../../interface/cohort";

@Component({
  selector: 'app-cohort-time-pick',
  templateUrl: './cohort-time-pick.component.html',
  styleUrls: ['./cohort-time-pick.component.less']
})
export class CohortTimePickComponent implements OnInit {

  @Input() cohort: Cohort;
  @Input() @InputBoolean() disabled: boolean;

  CohortTimeType = CohortTimeType
  constructor() { }

  ngOnInit(): void {
  }

}
