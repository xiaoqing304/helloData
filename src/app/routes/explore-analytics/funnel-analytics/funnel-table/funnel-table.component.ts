import {Component, EventEmitter, Input, OnChanges, OnInit, Output, SimpleChanges} from '@angular/core';
import {DataSource} from "../../../../shared/tt-chart/chart";
import {FunnelAnalyticsService} from "../funnel-analytics.service";
import {formatNumber} from "../../../../shared/utils/unit";
import {ChartFilter, ChartState, ViewStyle} from "../../../../interface/base";
import {ExploreService} from "../../../../core/services/explore.service";
import {ChartResponseStatus} from "../../../../interface/response";

@Component({
  selector: 'app-funnel-table',
  templateUrl: './funnel-table.component.html',
  styleUrls: ['./funnel-table.component.less']
})
export class FunnelTableComponent implements OnInit, OnChanges {

  private tableSource: DataSource;
  @Input() formData: any;
  @Input() dataSource: DataSource;
  @Output() stateChange = new EventEmitter()

  loading = false;
  columns: {key: string, title: string}[] = []
  tableData: Record<string, any>[] = [];
  constructor(
    private exploreService: ExploreService,
    private funnelAnalyticsService: FunnelAnalyticsService,
  ) { }

  get form () {
    return this.funnelAnalyticsService.form;
  }

  formatNumber = formatNumber;
  percent = (v) => isNaN(v) ? '-' : formatNumber(v * 100) + '%'

  ngOnInit(): void {
  }

  ngOnChanges(changes: SimpleChanges) {
    if (changes.hasOwnProperty('dataSource')) {
      this.transformData();
    }
  }

  disChecked(record: Record<string, any>) {
    return this.form.get('state')?.value?.filter?.some((i: ChartFilter) => i.field === 'group' && i.values.length === 1 && i.values[0] === record.group);
  }
  hasChecked(record: Record<string, any>) {
    return this.form.get('state')?.value?.filter?.some((i: ChartFilter) => i.field === 'group' && i.values.includes(record.group))
  }
  onItemChecked(record: Record<string, any>, checked: boolean) {
    const state: ChartState = {...this.form.get('state')?.value};
    state.filter = state.filter.map(i => {
      if (i?.field !== 'group') {
        return i
      }
      i.values = i.values || [];
      if (checked) {
        return {field: 'group', values: Array.from(new Set([...(i.values.length < 2 ? i.values : i.values.slice(1)), record.group]))}
      } else if (i.values.length > 1) {
        return {field: 'group', values: i.values.filter(ii => ii !== record.group)}
      } else {
        return i;
      }
    });
    this.form.get('state').setValue(state);
    this.stateChange.emit(state)
  }

  createTableData() {
    const {data, columnValues, columns} = this.dataSource
    const list = [];
    const tableColumns = [];
    if (columnValues.group) {
      tableColumns.push({key: 'group', title: this.form.get('compareType').value === 'crowd' ? '人群' : this.form.get('dimension.0').value.field.alias});
      columnValues.group.forEach(i => {
        const item: Record<string, any> = {group: i}
        list.push(item)
        data.forEach(record => {
          if (record.group === i) {
            item[record.dim_stable] = record.value;
          }
        })
      })
    } else {
      const item: Record<string, any> = {}
      list.push(item)
      data.forEach(record => {
        item[record.dim_stable] = record.value;
      })
    }
    const stepColumn = columns.find(i => i.name === 'dim_stable');
    columnValues.dim_stable.forEach((_, i) => {
      tableColumns.push({key: 'r' + i, title: !i ? '总体转化率' : ''});
      tableColumns.push({key: i + 1 + '', title: stepColumn.labelFormat(i + 1)})
    })

    list.forEach(item => {
      columnValues.dim_stable.forEach((_, i) => {
        if (i < columnValues.dim_stable.length - 1) {
          item['r' + (i + 1)] = item[i + 2] / item[i + 1];
        } else {
          item.r0 = item[_] / item[1]
        }
      })
    })
    this.tableData = list;
    this.columns = tableColumns;
  }

  transformData() {
    if (!this.dataSource) {
      return;
    }
    if (this.dataSource.columnValues.time?.length > 1) {
      this.loading = true;
      this.exploreService.exploreChart({...this.formData, view: ViewStyle.funnel, drill_state: {...this.formData.drill_state, time_window: 'off'}})
        .subscribe(v => {
          if (v.status === ChartResponseStatus.SUCCESS) {
            this.tableSource = {...this.dataSource, data: v.dataSource.data || []}
            this.createTableData();
            this.loading = false;
          } else if (v.status === ChartResponseStatus.ERR) {
            this.loading = false;
          }
        })
    } else {
      this.tableSource = this.dataSource;
      this.createTableData();
    }
  }

}
