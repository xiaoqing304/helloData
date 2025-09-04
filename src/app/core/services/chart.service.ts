import {Injectable} from '@angular/core';
import {I18nService} from "./i18n.service";
import {abbrNum, addChineseUnit, createNumberFormatter, formatNumber} from "../../shared/utils/unit";
import {preprocessData} from "../../shared/utils/dataTransform";
import {Column, DataSource} from "../../shared/tt-chart/chart";
import {dateMoment} from "../../shared/tt-chart/chart/utils";
import {Observable, of, Subject, throwError} from "rxjs";
import {HttpClient} from "@angular/common/http";
import {shareReplay} from "rxjs/operators";
import {LocalType} from "../../interface/base";
import {ChartQuery} from "../../interface/query";
import {ValueFormatter} from "../../interface/track-meta";
import {createValueFormatter} from "../../shared/value-format-config/fomatter";
import momentTz from 'moment-timezone';

@Injectable({
  providedIn: 'root'
})
export class ChartService {

  collapsedChange = new Subject();
  mapCache: {[k: string]: Observable<any>} = {}
  defaultNumFormat = formatNumber;
  constructor(
    private i18nService: I18nService,
    private http: HttpClient
  ) { }

  createChartDataSource(formData, response, notEllipsis = false, doubleYField?: string): DataSource {
    this.createDefaultNumFormatter(response.dataSource);
    return preprocessData(response, this.createNumberFormat(formData), formData, notEllipsis, doubleYField);
  }

  createNumberFormat(formData: ChartQuery): Column['labelFormat'] {
    if (formData.drill_state?.aggregators?.length) {
      const formatInfo: {[measureName: string]: ValueFormatter} = {};
      formData.drill_state.aggregators.forEach(item => {
        if (item.dim?.ext_info) {
          try {
            formatInfo[item.dim.alias] = JSON.parse(item.dim.ext_info).format || 'number';
          } catch (e) {
          }
        }
      })
      const formatters = Object.values(formatInfo);
      if (!formatters.length) {
        return this.numberFormatFn;
      }
      const hasMultipleFormat = formatters.length > 1 && new Set(formatters).size !== 1;
      return (value, pos, dataItem) => {
        switch (pos) {
          case "chart":
            return hasMultipleFormat || formatters[0] === 'number' ? addChineseUnit(value) : createValueFormatter(formatters[0])(value)
          case "tooltip":
          case "file":
          case "table":
            return createValueFormatter(formatInfo[dataItem?.measure] || 'number')(value)
          case "origin":
            return value;
        }
      }
    }
    return this.numberFormatFn
  }

  numberFormatFn = (value: number, pos?: string) => {
    if (pos === 'tooltip' || pos === 'table') {
      return this.defaultNumFormat(value);
    }
    if (this.i18nService.local === LocalType.EN) {
      return abbrNum(value)
    } else {
      return addChineseUnit(value)
    }
  }

  createDefaultNumFormatter(dataSource: DataSource) {
    const max = Math.max(...dataSource.columnValues.value);
    const min = Math.min(...dataSource.columnValues.value);
    this.defaultNumFormat = createNumberFormatter(max === min ? max : max - min);
  }

  timeLineTitleFormat = (title, dataSource: DataSource,timezone?:string) => {
    let current = dateMoment(title);
    const lastMonth = dateMoment(title - 3600 * 1000 * 24)
    let diff = dataSource.timeWindow;
    let daysInMonth = dateMoment().month(lastMonth.month()).daysInMonth()
    const timeOffset = momentTz.tz(timezone).format('Z')
    if (dataSource.resolution >= 3600 * 1000 * 24 * 30) {
      diff = 3600 * 1000 * 24 * daysInMonth
    }
    let  prev = current.valueOf() - diff;
    if (prev <= dataSource.start.time) {
      prev = dataSource.start.time
    }else if (title >= dataSource.end.time){
      current = dateMoment(dataSource.end.time)
    }
    if (current.isSame(prev, 'day')) {
      return timezone === 'Asia/Shanghai' ?  dateMoment(prev).format('YYYY-MM-DD HH:mm:ss') + ' ~ ' + current.format('HH:mm:ss') : momentTz.tz(prev,timezone).format(`YYYY-MM-DD HH:mm:ss`) + ' ~ ' + momentTz.tz(current,timezone).format(`HH:mm:ss${timeOffset} 【 UTC${timeOffset} 】`)
    } else {
      return timezone === 'Asia/Shanghai' ? dateMoment(prev).format('YYYY-MM-DD HH:mm:ss') + ' ~ ' + current.format('YYYY-MM-DD HH:mm:ss') : momentTz.tz(prev,timezone).format(`YYYY-MM-DD HH:mm:ss`) + ' ~ ' + momentTz.tz(current,timezone).format(`YYYY-MM-DD HH:mm:ss 【 UTC${timeOffset} 】`)
    }
  }

  menuCollapsedChange () {
    this.collapsedChange.next()
  }

  loadMapJSON(name: string) {
    if (!name) {
      return throwError('地图名称不存在')
    }
    if (!this.mapCache[name]) {
      this.mapCache[name] = this.http.get<any>(`${location.origin}/assets/map/${name}.json`).pipe(shareReplay(1))
    }
    return this.mapCache[name];
  }
}
