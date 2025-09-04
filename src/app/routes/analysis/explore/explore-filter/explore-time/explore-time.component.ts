import { Component, OnInit, Input } from '@angular/core';
import { FormGroup } from '@angular/forms';

@Component({
  selector: 'app-explore-time',
  templateUrl: './explore-time.component.html',
  styleUrls: ['./explore-time.component.css']
})
export class ExploreTimeComponent implements OnInit {

  @Input() group: FormGroup;

  constructor() { }

  ngOnInit() {
  }
}
