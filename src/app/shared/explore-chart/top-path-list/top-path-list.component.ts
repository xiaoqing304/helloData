import {AfterViewInit, ChangeDetectorRef, Component, ElementRef, Input, OnDestroy, OnInit} from '@angular/core';
import {PathLink, TtChart} from "../../tt-chart/chart";
import {formatNumber} from "../../utils/unit";
import {Path} from "../../tt-chart/chart/component/Path";

@Component({
  selector: 'app-top-path-list',
  templateUrl: './top-path-list.component.html',
  styleUrls: ['./top-path-list.component.less']
})
export class TopPathListComponent implements OnInit, AfterViewInit, OnDestroy {

  @Input() links: PathLink[][];
  @Input() chart: TtChart;

  selected: PathLink[];
  height: string = '125px'

  constructor(
    private el: ElementRef,
    private cdr: ChangeDetectorRef
  ) {
  }

  ngOnInit(): void {
  }

  ngAfterViewInit() {
    setTimeout(() => {
      const {top} = this.el.nativeElement.getBoundingClientRect();
      const height = window.innerHeight - top - 54;
      this.height = height > 500 ? '500px' : height < 125 ? '125px' : (height + 'px');
      this.cdr.detectChanges();
    }, 200);
    window.addEventListener('click', this.clearSelect)
  }
  ngOnDestroy() {
    window.removeEventListener('click', this.clearSelect)
  }

  clearSelect = () => {
    this.selected = null;
    const view = this.chart.activeView as Path;
    view.chart.emit('clearTopView');
    this.cdr.detectChanges();
  }

  pathStr(links: PathLink[]) {
    return links.reduce((res, item) =>
      res + (res.endsWith(item.source) ? ' ➪ ' + item.target : ' | ' + item.source + ' ➪ ' + item.target),
      links[0]?.source);
  }

  format(n) {
    return n >  0 ? formatNumber(n) : '不计算人数'
  }

  selectChange() {
    const view = this.chart.activeView as Path;
    if (this.selected) {
      const links = view.edges.filter(i => this.selected.some(ii => ii.source === i.source && ii.target === i.target));
      const nodes = Array.from(new Set(links.reduce((r, i) => [...r, i.source, i.target], [])))
        .map(i => view.nodeMap[i]);
      view.chart.emit('customPathHighlight',
        {nodes, links, value: this.selected[0]?.value, rank: this.links.indexOf(this.selected)})
    }
  }

}
