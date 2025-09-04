import {ChangeDetectorRef, Component, Input, OnDestroy, OnInit} from '@angular/core';
import {Column, DataSource} from "../../tt-chart/chart";
import {dateMoment} from "../../tt-chart/chart/utils";
import {formatNumber} from "../../utils/unit";
import {getNotOneValueColumns, onlyOneValue} from "../../utils/xlsx";
import {InputBoolean} from "ng-zorro-antd";
import throttle from 'lodash/throttle'
import {CommonService} from "../../../core/services/common.service";
import {calculateColor} from "../../utils/color";
import { Router } from '@angular/router';
import { TrackServerReqService } from 'src/app/core/services/track-server-req.service';
import { transposeDataSourceByField } from '../../utils/dataTransform';
import {inScreenshot} from "../../utils/cookie";
import momentTz from 'moment-timezone';

const EXPLORE_PAGE_SIZE = 'EXPLORE_PAGE_SIZE'
@Component({
  selector: 'app-chart-table',
  templateUrl: './chart-table.component.html',
  styleUrls: ['./chart-table.component.less']
})
export class ChartTableComponent implements OnInit, OnDestroy {

  private data: DataSource;
  @Input() set dataSource(v: DataSource) {

    if (v !== this.data) {
      this.data = transposeDataSourceByField(v, 'measure')
      this.init();
    }
  } get dataSource() {
    return this.data;
  };
  @Input() size: 'default' | 'small';
  @Input() @InputBoolean() isRetentionTimeStr = false;
  pageSize = inScreenshot() ? 100 : +localStorage.getItem(EXPLORE_PAGE_SIZE) || 10
  page = 1;
  listOfColumns = [];
  listOfData: any[] = [];
  pageVisible = false;
  atBottom = false;
  initialLoading = true;
  vT: any;
  max: number;
  min: number;
  total :number;
  constructor(
    private commonService: CommonService,
    private changeDetectorRef: ChangeDetectorRef,
    private router:Router,
    private tsr: TrackServerReqService,
  ) {
  }

  get userNameClass () {
    return this.commonService.usernameOverClassName;
  }

  get currentAppSchema(){
    return this.tsr.currentApp.projectScheme;
  }

  ngOnInit(): void {
    document.getElementById('explore-page-main-scroll-view')?.addEventListener('scroll', this.onScroll)
  }
  ngOnDestroy() {
    document.getElementById('explore-page-main-scroll-view')?.removeEventListener('scroll', this.onScroll)
  }


  onScroll = throttle((ev) => {
    if (ev.target.scrollTop + ev.target.offsetHeight >= ev.target.scrollHeight - 20) {
      this.pageVisible = false;
      this.atBottom = true;
      this.changeDetectorRef.detectChanges();
      clearTimeout(this.vT);
      return;
    }
    this.atBottom = false;
    this.pageVisible = true;
    this.changeDetectorRef.detectChanges();
    clearTimeout(this.vT);
    this.vT = setTimeout(() => {
      this.pageVisible = false;
      this.changeDetectorRef.detectChanges();
    }, 3000)
  }, 300)

  init() {
    if (!this.dataSource) {
      this.listOfColumns = [];
      this.listOfData = [];
      return;
    }
    const values = this.dataSource.columns.filter(i => i.axis === 'y')
      .reduce((res, col) => res.concat(this.dataSource.columnValues[col.name]), [])
      .filter(i => typeof i === 'number')
    this.max = Math.max(...values);
    this.min = Math.min(...values);
    this.listOfColumns = getNotOneValueColumns(this.dataSource)
      .map(i => {
        return {
          name: i.name,
          alias: i.alias,
          desc: i.state?.desc,
          ellipsis: i.dataType === 'Date' && this.size === 'small',
          sortOrder: null,
          sortDirections: ['ascend', 'descend', null],
          sortFn: this.createSortFn(i),
          format: i.labelFormat || (i.dataType === 'Date' ? (v) => this.dateFormat(v) : (v) => v),
          filterMultiple: i.dataType !== 'Category' ? undefined : true,
          filterFn: i.dataType !== 'Category' ? undefined :  (list: string[], item: any) => list.includes(item[i.name]),
          listOfFilter: i.dataType !== 'Category' ? undefined : this.dataSource.columnValues[i.name].map(ii => ({label: ii, value: ii})),
          filterVisible: false,
          isValue: i.axis === 'y',
          filterValues: [],
          isGroupBy: i.isGroupBy
        }
      })
      // if (this.isGroupBy()) {
      //   this.listOfColumns.push({
      //     name: 'percent',
      //     alias: undefined,
      //     desc: undefined,
      //     ellipsis: false,
      //     sortOrder: null,
      //     sortDirections: ['ascend', 'descend', null],
      //     sortFn: null,
      //     format: null,
      //     filterMultiple: true,
      //     filterFn: null,
      //     listOfFilter: null,
      //     filterVisible: false,
      //     isValue: false,
      //     filterValues: [],
      //   })
      // }
    this.filterData();
  }

  isGroupBy() {
    return this.listOfColumns.some(i =>i.name === 'dimension' || i.isGroupBy);
  }

  filterData() {
    let colNames = this.dataSource.columns.filter(i => i.axis === 'y').map(i => i.name);
    this.listOfData = this.dataSource.data.filter(dataItem => {
      return this.listOfColumns.every(i => i.filterFn && i.filterValues?.length ? i.filterFn(i.filterValues, dataItem) : true)
    })
    setTimeout(() => this.initialLoading = false)
    if (this.isGroupBy()) {
      this.listOfData = this.listOfData.map(i => {
        let colTotal = {}
        for (const key of colNames) {
          let value = i[key] ? i[key] : 0
          let total = this.listOfData.filter(ii => ii.time == i.time).reduce((p,c) =>{
            const v = c[key] ? c[key] : 0
            p = p + v
            return p
          },0)
          let percent = (value / total * 100).toFixed(2) + '%'
          colTotal[`${key}_percent`] = percent
        }
        return {...i,...colTotal}
      })
    }
  }

  calcColor(value: number) {
    const r = (this.max - value) / (this.max - this.min);
    return isNaN(r) ? null : calculateColor('#188cff', '#528dd2',  1 - r)
  }

  dateFormat(v) {
    if (this.isRetentionTimeStr) {
      return dateMoment(v).format('YYYY-MM-DD' + (this.dataSource.timeWindow >= 1000 * 3600 * 24 ? '' : ' HH:mm'))
    }
    const start = dateMoment(v).subtract(this.dataSource.timeWindow);
    const end = dateMoment(v);
    const startTime = this.dataSource.start.time
    const endTime = this.dataSource.end.time
    const timeStr = start.format('HH:mm:ss.SSS');
    const timezone = this.dataSource.timezone
    if(this.dataSource.timeWindow >= 3600 * 1000 * 24 * 30){
      let current = dateMoment(v);
      const lastMonth = dateMoment(v - 3600 * 1000 * 24)
      let daysInMonth = dateMoment().month(lastMonth.month()).daysInMonth()
      const diff = 3600 * 1000 * 24 * daysInMonth
      let  prev = v.valueOf() - diff;
      if (prev <= startTime) {
        prev = startTime
      }else if (v >=endTime){
        current = dateMoment(endTime)
      }
      return momentTz.tz(prev,timezone).format('YYYY/MM/DD HH:mm:ss') + ' ~ ' + momentTz.tz(current,timezone).format('YYYY/MM/DD HH:mm:ss')
      // return dateMoment(prev).format('YYYY/MM/DD HH:mm:ss') + ' ~ ' + current.format('YYYY/MM/DD HH:mm:ss')
    }else if (this.dataSource.timeWindow >= 1000 * 3600 * 24 && timeStr === '00:00:00.000') {
      return momentTz.tz(start,timezone).format('YYYY/MM/DD HH:mm') + ' ~ ' + momentTz.tz(end,timezone).format('YYYY/MM/DD HH:mm');
      // return start.format('YYYY/MM/DD HH:mm') + ' ~ ' + end.format('YYYY/MM/DD HH:mm');
    } else if (this.dataSource.timeWindow > 1000 * 60 && timeStr.endsWith(':00.000')) {
      return momentTz.tz(start,timezone).format('YYYY/MM/DD HH:mm') + ' ~ ' + (start.isSame(end, 'day') ? momentTz.tz(end,timezone).format('HH:mm') : momentTz.tz(end,timezone).format('YYYY/MM/DD HH:mm'))
      // return start.format('YYYY/MM/DD HH:mm') + ' ~ ' + (start.isSame(end, 'day') ? end.format('HH:mm') : end.format('YYYY/MM/DD HH:mm'));
    } else{
      return momentTz.tz(start,timezone).format('YYYY/MM/DD HH:mm:ss.SSS') + ' ~ ' + (start.isSame(end, 'day') ? momentTz.tz(end,timezone).format('HH:mm:ss.SSS') : momentTz.tz(end,timezone).format('YYYY/MM/DD HH:mm:ss.SSS'))
      // return start.format('YYYY/MM/DD HH:mm:ss.SSS') + ' ~ ' + (start.isSame(end, 'day') ? end.format('HH:mm:ss.SSS') : end.format('YYYY/MM/DD HH:mm:ss.SSS'));
    }
  }

  createSortFn(i: Column) {
    const key = i.name
    if (i.isNumberType) {
      return sortNumberFunc(key)
    }
    switch (i.dataType) {
      case "Category":
        return (a, b) => String(i.labelFormat ? i.labelFormat(a[key]) : a[key])
          .localeCompare(i.labelFormat ? i.labelFormat(b[key]) : b[key])
      case "Date":
        return (a, b) => dateMoment(a[key]).valueOf() - dateMoment(b[key]).valueOf();
      case "Linear":
        return sortNumberFunc(key)
    }
  }

  numberFormat(v) {
    return formatNumber(v)
  }

  pageSizeChange() {
    localStorage.setItem(EXPLORE_PAGE_SIZE, String(this.pageSize))
  }
  filterOk(column) {
    this.filterData();
    column.filterVisible = false;
  }
  filterReset(column) {
    column.filterValues = [];
    this.filterData();
  }

  backTop() {
    const view = document.getElementById('explore-page-main-scroll-view')
    view.scrollTop = 0
  }

  goToEventFlow(column:string,data:string){
    this.router.navigate(["/crowd/event-flow"], {
      queryParams: {project:this.currentAppSchema,user_id:data}
    });
  }

  isUserIdColumn(colName: string) {
    return /^(actor_user_id|user_id|用户ID)$/i.test(colName);
  }

}


const sortNumberFunc = (key: string) => {
  return (a, b) => {
    if (isNaN(a[key])) {
      return 1
    }
    if (isNaN(b[key])) {
      return -1
    }
    return +a[key] - b[key]
  }
}


