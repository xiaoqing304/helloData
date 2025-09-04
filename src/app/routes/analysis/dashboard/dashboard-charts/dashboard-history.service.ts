import {Injectable} from '@angular/core';
import localforage from 'localforage';
import {TabStatus} from "../../../../core/services/explore.service";
import {fromPromise} from "rxjs/internal-compatibility";
import {BehaviorSubject, Observable, of, Subject} from "rxjs";
import {map} from "rxjs/operators";


export interface DashboardChartHistory {
  id: string;
  start: number;
  end: number;
  name: string;
  status: TabStatus;
}

export interface DashboardHistory {
  id: string;
  time: number;
  charts: DashboardChartHistory[];
  formValue?: any;
}

const store = localforage.createInstance({
  driver: localforage.INDEXEDDB,
  storeName: 'dashboard-history'
})

const KEY = '_DH_'

@Injectable()
export class DashboardHistoryService {

  private sub = new Subject<DashboardHistory[]>()
  private dashboardId: string;
  private history: DashboardHistory[] = [];
  current: number;

  constructor() {
  }

  get currentHistory() {
    let h = this.history.find(i => i.time === this.current);
    if (!h) {
      h = {id: this.dashboardId, time: this.current, charts: []};
      this.history.push(h)
    }
    return h
  }

  init(dashboardId: string) {
    this.dashboardId = dashboardId;
    this.changeTime(Date.now());
  }

  changeTime(time: number) {
    this.current = time;
  }
  updateFormValue(value) {
    this.currentHistory.formValue = value;
  }

  getChartHistory(): Observable<DashboardHistory[]> {
    if (!this.history?.length) {
      store.getItem(KEY + this.dashboardId).then((v: DashboardHistory[] | null) => {
        this.history = v || [];
        this.sub.next(v || []);
      }).catch(e => {
        console.warn(e);
        this.sub.error([]);
      })
    }
    return this.sub.asObservable();
  }

  updateDashboardHistory() {
    store.setItem(KEY + this.dashboardId, this.history).then().catch(e => console.warn(e))
  }

  updateChart(chartHistory: DashboardChartHistory) {
    const {charts} = this.currentHistory;
    const h = charts.find(i => i.id === chartHistory.id);
    if (!h) {
      charts.push(chartHistory)
    } else {
      Object.assign(h, chartHistory);
    }
    this.sub.next(this.history);
    this.updateDashboardHistory();
  }

  clearHistory(history?: DashboardHistory) {
    if (history) {
      this.history = this.history.filter(i => i.time !== history.time);
    } else {
      this.history = []
    }
    this.sub.next(this.history);
    this.updateDashboardHistory();
  }

}
