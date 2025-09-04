import { Component, OnInit, Input } from '@angular/core';
import { FormGroup } from '@angular/forms';

@Component({
  selector: 'app-explore-pie',
  templateUrl: './explore-pie.component.html',
  styleUrls: ['./explore-pie.component.css']
})
export class ExplorePieComponent implements OnInit {

  @Input() group: FormGroup;

  constructor() { }

  ngOnInit() {
  }

}
