import {Component, OnInit} from '@angular/core';
import {TrackServerReqService} from 'src/app/core/services/track-server-req.service';
import {PredefinedMetricInfo} from 'src/app/interface/track-meta';
import {ColumnCfg} from "../../../shared/common-table/common-table.component";

@Component({
  selector: 'app-user-variable',
  templateUrl: './user-variable.component.html',
  styleUrls: ['./user-variable.component.less']
})
export class UserVariableComponent implements OnInit {
  projectId: number
  defaultShowKey = ['alias', 'by', 'description',];
  loading = false;
  columns: ColumnCfg[] = [
    // todo
    {
      key: 'alias', name: '名称', filter: 'fuzzy', ellipsis: true, filterWidth: '260px',
      filterFn: (value, data) =>
        String(
          data.alias
          + '$$' + data.description
        ).toLowerCase().includes(value?.trim().toLowerCase())
    },
    {key: 'field_type', name: '归因方式', useTableFilter: true, filter: 'select', format: (value, data) => value === 'lookup_column' ? '最终' : '最近'},
    {key: 'description', name: '描述'},

  ]

  variableList: PredefinedMetricInfo[] = []

  constructor(
    private tsr: TrackServerReqService,
  ) {
  }

  ngOnInit() {
    this.getUserVariableList(this.tsr.currentApp.projectId)
    this.tsr.appChange.subscribe(v => {
      this.projectId = v
      this.getUserVariableList(v)
    })

  }


  getUserVariableList(id: number) {
    this.loading = true;
    this.tsr.getPredefinedMetricList('variable', id).subscribe(data => {
      this.loading = false;
      this.variableList = data
    }, e => this.loading = false)
  }

}

