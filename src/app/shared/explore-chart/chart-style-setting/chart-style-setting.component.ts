import {Component, EventEmitter, Input, OnChanges, OnInit, Output, SimpleChanges} from '@angular/core';
import {ChartStyle, ViewStyle} from "../../../interface/base";
import {merge, clone} from 'lodash'
@Component({
  selector: 'app-chart-style-setting',
  templateUrl: './chart-style-setting.component.html',
  styleUrls: ['./chart-style-setting.component.less']
})
export class ChartStyleSettingComponent implements OnInit, OnChanges {

  chartStyle: ChartStyle = {
    yAxis: {
      min: null,
      max: null
    },
    retentionReverse: false
  }

  @Input() view: ViewStyle;
  @Input() data: ChartStyle;
  @Output() onOk = new EventEmitter<ChartStyle>()
  constructor() { }

  ngOnInit(): void {
  }

  ngOnChanges(changes: SimpleChanges) {
    if (changes.hasOwnProperty('data')) {
      merge(this.chartStyle, this.data)
    }
  }

  onChartStyleOk() {
    this.onOk.emit(clone(this.chartStyle))
  }

  readonly ViewStyle = ViewStyle;
}
