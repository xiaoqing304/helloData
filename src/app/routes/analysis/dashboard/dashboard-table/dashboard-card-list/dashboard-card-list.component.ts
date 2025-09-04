import {
  ChangeDetectionStrategy,
  ChangeDetectorRef,
  Component,
  ElementRef,
  Input,
  OnDestroy,
  OnInit,
  ViewChild
} from '@angular/core';
import {DashboardInfo} from "../../../../../interface/dashboard";
import {CommonService} from "../../../../../core/services/common.service";
import {CdkVirtualScrollViewport} from "@angular/cdk/scrolling";
import debounce from 'lodash/debounce'
import {NavigationEnd, Router} from "@angular/router";
import {Subscription} from "rxjs";
import {filter} from "rxjs/operators";

@Component({
  changeDetection: ChangeDetectionStrategy.OnPush,
  selector: 'app-dashboard-card-list',
  templateUrl: './dashboard-card-list.component.html',
  styleUrls: ['./dashboard-card-list.component.less']
})
export class DashboardCardListComponent implements OnInit, OnDestroy {

  private list: DashboardInfo[] = [];
  @Input() set dashboardList(v: DashboardInfo[]) {
    if (this.list !== v) {
      this.list = v || [];
      this.updateList();
    }
  }
  @ViewChild(CdkVirtualScrollViewport, {static: false}) scrollView: CdkVirtualScrollViewport;
  size: number;
  renderList: DashboardInfo[][] = [];
  gridCol: string;
  urlSub: Subscription;

  constructor(
    private el: ElementRef,
    private commonService: CommonService,
    private route: Router,
    private cdr: ChangeDetectorRef
  ) {
    this.urlSub = route.events
      .pipe(filter(ev => ev instanceof NavigationEnd && ev.url === '/analysis/dashboard'))
      .subscribe(v => {
        setTimeout(() => this.scrollView?.checkViewportSize(), 1000)
      })
  }

  ngOnInit(): void {
    window.addEventListener('resize', this.onResize);
  }
  ngOnDestroy() {
    window.removeEventListener('resize', this.onResize);
    this.urlSub.unsubscribe();
  }

  onResize = debounce(() => {
    this.updateList();
  }, 400)

  measureRowSize() {
    this.size = window.innerWidth / 280 | 0;
    this.gridCol = `repeat(${this.size}, 1fr)`;
  }

  isMyDashboard(item: DashboardInfo) {
    return item.creator === this.commonService.username
  }

  updateList() {
    const my = [];
    this.measureRowSize();
    const others = this.list.reduce((res, item) => {
      if (item.status) {
        pushRow(this.isMyDashboard(item) ? my : res, item, this.size);
      }
      return res
    }, []);
    this.renderList = [...my, ...others];
    this.cdr.detectChanges();
    setTimeout(() => this.scrollView.checkViewportSize())
  }

}

function pushRow(arr: DashboardInfo[][], item: DashboardInfo, size: number) {
  if (!arr.length) {
    arr.push([])
  }
  const last = arr[arr.length - 1];
  if (last.length < size) {
    last.push(item)
  } else {
    arr.push([item])
  }
}
