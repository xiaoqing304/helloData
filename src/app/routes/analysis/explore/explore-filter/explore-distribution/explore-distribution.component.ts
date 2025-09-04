import { Component, OnInit, Input } from '@angular/core';
import { FormGroup } from '@angular/forms';

@Component({
  selector: 'app-explore-distribution',
  templateUrl: './explore-distribution.component.html',
  styleUrls: ['./explore-distribution.component.css']
})
export class ExploreDistributionComponent implements OnInit {

  @Input() group: FormGroup;

  constructor() { }

  ngOnInit() {
  }

}
