import {Component, Input, OnChanges, OnInit, SimpleChanges} from '@angular/core';
import {TrackServerReqService} from "../../core/services/track-server-req.service";

@Component({
  selector: 'app-event-trend',
  templateUrl: './event-trend.component.html',
  styleUrls: ['./event-trend.component.less']
})
export class EventTrendComponent implements OnInit, OnChanges {

  loading = true
  options;
  @Input() event: string;
  constructor(
    private tsr: TrackServerReqService
  ) { }

  ngOnInit(): void {
    this.loadChartData()
  }

  ngOnChanges(changes: SimpleChanges) {
    if (changes.hasOwnProperty('event') && changes.event.currentValue !== changes.event.previousValue) {
      this.loadChartData()
    }
  }
  get username() {
    return this.tsr.ageisUserInfo.name
  }

  loadChartData() {
    if (!this.event) {
      return;
    }
    this.loading = true;
    this.tsr.getEventTrendData(this.event).subscribe(v => {
      this.loading = false;
      this.options = {
        type: 'line',
        dataSource: v
      }
    }, error => {
      this.loading = false;
    })
  }
}
