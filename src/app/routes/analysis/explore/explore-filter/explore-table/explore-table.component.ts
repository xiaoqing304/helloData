import { Component, Input, OnInit } from '@angular/core';
import { FormGroup } from '@angular/forms';

@Component({
  selector: 'app-explore-table',
  templateUrl: './explore-table.component.html',
  styleUrls: ['./explore-table.component.css']
})
export class ExploreTableComponent implements OnInit {

  @Input() group: FormGroup;

  constructor() { }

  ngOnInit() {
  }

}
