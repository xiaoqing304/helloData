import {Component, OnDestroy, OnInit, QueryList, ViewChildren} from '@angular/core';
import {ChartItemComponent} from "../../../shared/chart-item/chart-item.component";

@Component({
  selector: 'app-crowd-analysis',
  templateUrl: './crowd-analysis.component.html',
  styleUrls: ['./crowd-analysis.component.less']
})
export class CrowdAnalysisComponent implements OnInit, OnDestroy {

  chartList: any[] = [];
  params: any;
  timer: any;
  @ViewChildren(ChartItemComponent) chartCompList: QueryList<ChartItemComponent>;
  constructor() { }

  ngOnInit(): void {
  }

  ngOnDestroy() {
    clearTimeout(this.timer);
  }

  chartListChange(ev) {
    this.params = ev?.params;
    this.chartList = ev?.charts || [];
    clearTimeout(this.timer);
    this.timer = setTimeout(() => {
      const comps = this.chartCompList.toArray();
      this.loadChart(comps);
    }, 200)
  }

  loadChart(comps: ChartItemComponent[]) {
    const itemComp = comps.shift();
    if (!itemComp) return;
    const sub = itemComp.viewUpdated.subscribe(v => {
      sub.unsubscribe();
      this.loadChart(comps);
    })
    itemComp.loadData();
  }


}
