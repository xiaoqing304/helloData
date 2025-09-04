import {Component, Input, OnInit} from '@angular/core';
import {CrowdFilter, CrowdFilterType} from "./crowd-filter";
import {CohortTimeType} from "../../../../../interface/cohort";

@Component({
  selector: 'app-crowd-filter-group',
  templateUrl: './crowd-filter-group.component.html',
  styleUrls: ['./crowd-filter-group.component.less']
})
export class CrowdFilterGroupComponent implements OnInit {

  @Input() crowdFilter: CrowdFilter;
  CohortTimeType = CohortTimeType;
  constructor() { }

  get filterArr() {
    return this.crowdFilter.filterArray;
  }

  ngOnInit(): void {
  }

  hasTypeFilter(type: CrowdFilterType) {
    return !this.crowdFilter.isRoot && this.filterArr.controls?.some(i => i.get('type')?.value === type)
  }

  convertLetter(num: number) {
    return num <= 26 ?
      String.fromCharCode(num + 64) : this.convertLetter(~~((num - 1) / 26)) + this.convertLetter(num % 26 || 26);
  }
}
