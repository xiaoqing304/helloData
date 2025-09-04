import {Component, Input, OnDestroy, OnInit} from '@angular/core';
import {FormGroup} from "@angular/forms";
import {Subscription} from "rxjs";
import {dateMoment} from "../../../../../shared/tt-chart/chart/utils";
import {NzModalService} from "ng-zorro-antd";

@Component({
  selector: 'app-explore-retention',
  templateUrl: './explore-retention.component.html',
  styleUrls: ['./explore-retention.component.css']
})
export class ExploreRetentionComponent implements OnInit {
  @Input() group: FormGroup;

  constructor() { }

  ngOnInit(): void {
  }

}
