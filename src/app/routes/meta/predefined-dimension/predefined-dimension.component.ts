import {Component, OnInit} from '@angular/core';
import {filter} from 'rxjs/operators';
import {TrackServerReqService} from 'src/app/core/services/track-server-req.service';
import {PredefinedMetricInfo} from 'src/app/interface/track-meta';

@Component({
  selector: 'app-predefined-dimension',
  templateUrl: './predefined-dimension.component.html',
  styleUrls: ['./predefined-dimension.component.less']
})
export class PredefinedDimensionComponent implements OnInit {
  loading = true;
  projectId: number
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
    {key: 'description', name: '维度定义'},

  ]
  dimensionList: PredefinedMetricInfo[] = []

  constructor(
    private tsr: TrackServerReqService,
  ) {
  }

  ngOnInit() {
    this.getPredefinedDimensionList(this.tsr.currentApp.projectId)
    this.tsr.appChange.subscribe(v => {
      this.projectId = v
      this.getPredefinedDimensionList(v)
    })
  }

  getPredefinedDimensionList(id: number) {
    this.loading = true;
    this.tsr.getPredefinedMetricList('dimension', id).subscribe(v => {
      this.dimensionList = v.filter(item => !item.alias.includes('.'));
      this.loading = false;
    }, e => this.loading = false)
  }

}
