import {Component, Input, OnInit} from '@angular/core';
import {Cohort} from "../cohort";
import {CohortTimeUnit} from "../../../../../interface/cohort";

@Component({
  selector: 'app-cohort-activity-pick',
  templateUrl: './cohort-activity-pick.component.html',
  styleUrls: ['./cohort-activity-pick.component.less']
})
export class CohortActivityPickComponent implements OnInit {

  @Input() cohort: Cohort;

  CohortTimeUnit = CohortTimeUnit
  constructor() { }

  ngOnInit(): void {
  }

}
