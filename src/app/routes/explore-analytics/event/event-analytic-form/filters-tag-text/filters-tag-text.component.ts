import {Component, Input, OnInit} from '@angular/core';
import {Filter} from "../../../../../interface/base";

@Component({
  selector: 'app-filters-tag-text',
  templateUrl: './filters-tag-text.component.html',
  styleUrls: ['./filters-tag-text.component.less']
})
export class FiltersTagTextComponent implements OnInit {

  @Input() filters: Filter[];
  constructor() { }

  ngOnInit(): void {
  }

}
