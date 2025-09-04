import { Component, OnInit } from '@angular/core';
import {EventAnalyticsService} from "../../event-analytics.service";
import {showOpenResolution, showTimeCompare} from "../../../query-builder";
import {FormArray, FormGroup} from "@angular/forms";

@Component({
  selector: 'app-analytics-config',
  templateUrl: './analytics-config.component.html',
  styleUrls: ['./analytics-config.component.less']
})
export class AnalyticsConfigComponent implements OnInit {

  constructor(
    private eventAnalyticsService: EventAnalyticsService
  ) { }

  get form() {
    return this.eventAnalyticsService.form;
  }

  get config() {
    return this.form.get('custom') as FormGroup
  }

  get showTimeCompare() {
    return showTimeCompare(this.form.getRawValue())
  }

  get showOffResolution() {
    return showOpenResolution(this.form.getRawValue())
  }

  ngOnInit(): void {
  }

}
