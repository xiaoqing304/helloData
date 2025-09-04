import {Component, OnInit} from '@angular/core';
import {TrackServerReqService} from 'src/app/core/services/track-server-req.service';
import {PredefinedMetricInfo} from 'src/app/interface/track-meta';

@Component({
  selector: 'app-predefined-metric',
  templateUrl: './predefined-metric.component.html',
  styleUrls: ['./predefined-metric.component.less']
})
export class PredefinedMetricComponent implements OnInit {
  projectId: number
  loading = false;
  defaultShowKey = ['alias', 'description',];
  columns = [
    // todo
    {
      key: 'alias', name: '名称', filter: 'fuzzy', ellipsis: true, filterWidth: '260px',
      filterFn: (value, data) =>
        String(
          data.alias
          + '$$' + data.description
        ).toLowerCase().includes(value?.trim().toLowerCase())
    },
    {key: 'description', name: '指标含义'},

  ]

  metricList: PredefinedMetricInfo[] = []

  constructor(
    private tsr: TrackServerReqService,
  ) {
  }

  ngOnInit() {
    this.getPredefineMetricList(this.tsr.currentApp.projectId)
    this.tsr.appChange.subscribe(v => {
      this.projectId = v
      this.getPredefineMetricList(v)
    })
  }


  getPredefineMetricList(id: number) {
    this.loading = true;
    this.tsr.getPredefinedMetricList('metric', id).subscribe(data => {
      this.loading = false;
      this.metricList = data
    }, e => this.loading = false)
  }

}
