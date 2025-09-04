import {Component, Input, OnInit} from '@angular/core';
import {FormGroup} from "@angular/forms";
import {Func, TableField} from "../../../../../interface/base";

@Component({
  selector: 'app-explore-path',
  templateUrl: './explore-path.component.html',
  styleUrls: ['./explore-path.component.css']
})
export class ExplorePathComponent implements OnInit {
  @Input() group: FormGroup;

  constructor() { }

  measureFilter(field: TableField, pos: 'DIM' | 'FUNC'): boolean {
    if (pos === 'FUNC') {
      return [Func.Count, Func.Unique].includes(field?.name as Func);
    } else {
      return field?.actor_key
    }
  }

  ngOnInit() {
  }

}
