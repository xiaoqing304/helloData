import {Component, EventEmitter, Input, OnChanges, OnInit, Output, SimpleChanges} from '@angular/core';
import {DataSource} from "../../../../shared/tt-chart/chart";
import {RetainAnalyticsService} from "../retain-analytics.service";
import {formatNumber} from "../../../../shared/utils/unit";
import {calculateColor} from "../../../../shared/utils/color";
import {ChartFilter, ChartState, ViewStyle} from "../../../../interface/base";
import {ExploreService} from "../../../../core/services/explore.service";
import {ChartResponseStatus} from "../../../../interface/response";
import {dateMoment, rectToolTip} from "../../../../shared/tt-chart/chart/utils";
import moment from 'moment';
import { ignoreElements } from 'rxjs/operators';
import { color10, color20 } from '../../../../shared/tt-chart/chart/colors'
import {Chart, registerShape, getEngine} from '@antv/g2';
// import {cartesian, createFieldPropMap, dateMoment, getPropFromMap, rectToolTip} from "../utils";

@Component({
  selector: 'app-retain-chart',
  templateUrl: './retain-chart.component.html',
  styleUrls: ['./retain-chart.component.less']
})
export class RetainChartComponent implements OnInit {
 
  private tableSource: DataSource;
  @Input() formData: any;
  @Input() dataSource: DataSource;
  @Input() view = '';
  @Output() stateChange = new EventEmitter()

  loading = false;
  columns = [];
  tableData: Record<string, any>[] = [];
  constructor(
    private exploreService: ExploreService,
    private RetainAnalyticsService: RetainAnalyticsService,
  ) { }

  get form () {
    return this.RetainAnalyticsService.form;
  }

  formatNumber = formatNumber;
  percent = (v) => isNaN(v) ? '-' : formatNumber(v * 100) + '%'

  ngOnInit(): void {
    // this.transformData();
  }

  ngOnChanges(changes: SimpleChanges) {
    
    // console.log(changes, 300000)
    // if (changes.hasOwnProperty('dataSource')) {
      setTimeout(() => {
        this.transformData();
       },1000)
      
    // }
  }

 

  transformData() {
    console.log(this.dataSource)
    console.log(this.formData)
    if (!this.dataSource) {
      return;
    }
     const chart = new Chart({
      container: 'container',
      autoFit: true,
      appendPadding: [20, 10],
      theme: {
        colors10: color10,
        colors20: color20
      },
      // scrollLegend: false,
      // showStepRate: false,
      // titleFormatter: 
      // xAxisTimeBase: 'end'
    });
    let data = [
      { time: '0609', end: 4, precent: 0.27 },
      { time: '0610', end: 11, precent: 0.40 },
      { time: '0611', end: 8, precent: 0.29  },
      { time: '0612', end: 11, precent: 0.35},
      { time: '0613', end: 9, precent: 0.23 },
    ];

    chart.data(data);
    chart.tooltip({
      showCrosshairs: true,
    shared: true,
    customContent: (title, data) => {
      return rectToolTip(title, data, this)
    }
    });
    chart.line()
    .position('time*precent')
    .shape('smooth') ;

// 渲染可视化
chart.render();
   
   
  }

}
