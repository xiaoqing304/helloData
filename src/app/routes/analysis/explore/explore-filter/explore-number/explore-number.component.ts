import { Component, OnInit, Input } from '@angular/core';
import { FormGroup } from '@angular/forms';

@Component({
  selector: 'app-explore-number',
  templateUrl: './explore-number.component.html',
  styleUrls: ['./explore-number.component.css']
})
export class ExploreNumberComponent implements OnInit {

  @Input() group: FormGroup;

  constructor() { }

  ngOnInit() {
    this.group.get('drill_state.group_by').setValue([]);
  }

}
