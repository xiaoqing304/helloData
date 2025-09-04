import {
  AfterViewInit,
  Component,
  ElementRef,
  EventEmitter,
  Input,
  OnDestroy,
  OnInit,
  Output,
  SimpleChanges
} from '@angular/core';
import {DataSource} from "../../../../shared/tt-chart/chart";
import {ExploreService} from "../../../../core/services/explore.service";
import {Func, ViewStyle} from "../../../../interface/base";
import {DistributionAnalyticsService} from "../distribution-analytics.service";
import {ChartQuery, DistributionAnalysisParam} from "../../../../interface/query";
import {dateMoment, sum} from "../../../../shared/tt-chart/chart/utils";
import {transposeDataSourceByField} from "../../../../shared/utils/dataTransform";
import {formatNumber} from "../../../../shared/utils/unit";
import DataSet from "@antv/data-set";
import {fromEvent} from "rxjs";

@Component({
  selector: 'app-distribution-table',
  templateUrl: './distribution-table.component.html',
  styleUrls: ['./distribution-table.component.less']
})
export class DistributionTableComponent implements OnInit, AfterViewInit, OnDestroy {
  private tableSource: DataSource;
  @Input() formData: ChartQuery;
  @Input() dataSource: DataSource;
  @Output() stateChange = new EventEmitter()

  width: string;
  total: {[k: string]: number} = {};
  loading = false;
  columns: {key: string, title: string, format: (v) => any}[] = []
  tableData: Record<string, any>[] = [];
  windowResize = fromEvent(window, 'resize').subscribe(v => this.width = this.elementRef.nativeElement.offsetWidth + 'px')
  constructor(
    private elementRef: ElementRef,
    private exploreService: ExploreService,
    private distributionAnalyticsService: DistributionAnalyticsService,
  ) { }

  ngAfterViewInit() {
    this.width = this.elementRef.nativeElement.offsetWidth + 'px';
  }

  ngOnDestroy() {
    this.windowResize.unsubscribe();
  }

  get form () {
    return this.distributionAnalyticsService.form;
  }

  get showRate() {
    return !!this.form.get('showRate').value
  }

  get isCompare() {
    return this.dataSource?.columnValues?.group?.length > 1
  }

  formatNumber = formatNumber;
  percent = (v, data) => {
    if (typeof v === 'string') return v;
    const total = this.total[this.isCompare ? data.group : 'default'];
    return isNaN(v) ? '-' : formatNumber(v / total * 100) + '%'
  }

  ngOnInit(): void {
  }

  ngOnChanges(changes: SimpleChanges) {
    if (changes.hasOwnProperty('dataSource')) {
      this.transformData();
    }
  }

  //
  transformData() {
    if (!this.dataSource || !this.formData) {
      return;
    }
    const {columnValues, columns, data} = this.dataSource;
    console.log(this.dataSource, this.formData)
    const params = this.formData.EAP as DistributionAnalysisParam;
    const tableColumns = [];
    const isCompare = this.isCompare;
    if (columnValues.time?.length > 1) {
      if (params.view === ViewStyle.box) {
        tableColumns.push({key: 'group', title: '类型',  format: (v) => v === 'avg' ? '平均数' : (params[v] + '分位数')})
        const keys = ['max', 'high', 'middle', 'low', 'min']
        if (params.avg) {
          keys.unshift('avg')
        }
        const list = keys.map(i => ({group: i}));
        const rev = [...list].reverse()
        data.forEach(item => {
          rev.forEach((v, i) => {
            v[item.time] = item.value[i]
          })
        })
        this.tableData = list;
      } else {
        tableColumns.push({key: 'group', title: params.compareType === 'crowd' ? '人群' : params.dimension[0].field.alias, format: columns.find(i => i.name === 'group').labelFormat || (v => v)});
        const dataset = new DataSet();
        const dv = dataset.createView().source(data);
        dv.transform({type: 'partition', groupBy: ['group']});
        this.tableData = Object.keys(dv.rows).map(k => {
          const v = {group: k.slice(1)};
          dv.rows[k].forEach(item => {
            v[item.time] = item.value
          })
          return v
        })
      }
      columnValues.time.forEach(time => {
        tableColumns.push({key: time, title: dateMoment(time).format('YYYY-MM-DD')})
      })
    } else {
      const {alias} = this.formData.drill_state.group_by[0];
      if (isCompare) {
        const total: { [k: string]: number } = {}
        data.forEach(item => {
          total[item.group] = (total[item.group] || 0) + (isNaN(item.value) ? 0 : +item.value)
        })
        tableColumns.push({key: 'group', title: params.compareType === 'crowd' ? '人群' : params.dimension[0].field.alias, format: columns.find(i => i.name === 'group').labelFormat || (v => v)});
        columnValues[alias].forEach(k => {
          tableColumns.push({key: k, title: k});
        })
        const newData = transposeDataSourceByField(this.dataSource, alias);
        this.tableData = newData.data;
        this.total = total;
      } else {
        const title = params.aggregator.func === Func.Count ? '次数' : '用户数';
        tableColumns.push(
          {key: alias, title: alias},
          {key: 'value', title: title + (this.showRate ? '占比' : '')}
        );
        const total = sum(data, ({value}) => isNaN(value as number) ? 0 : +value);
        this.total = {default: total};
        this.tableData = data;
      }
    }
    this.columns = tableColumns;
    console.log(this.columns, this.tableData)
  }

}
