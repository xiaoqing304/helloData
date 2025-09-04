import { Component, OnInit, Input } from '@angular/core';
import { FormGroup } from '@angular/forms';

@Component({
  selector: 'app-explore-box',
  templateUrl: './explore-box.component.html',
  styleUrls: ['./explore-box.component.css']
})
export class ExploreBoxComponent implements OnInit {

  @Input() group: FormGroup;

  constructor() { }

  ngOnInit() {
  }

}
