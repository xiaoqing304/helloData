import {
  AfterViewInit,
  Component,
  ElementRef,
  Input,
  OnChanges,
  OnDestroy,
  OnInit,
  SimpleChanges,
  ViewChild
} from '@angular/core';
import {Chart, registerShape, getEngine} from '@antv/g2';
import {ScheduleRecord} from "../alarm.type";
import {dateMoment} from "../../shared/tt-chart/chart/utils";
import {Point} from "@antv/g2/esm/interface";
import {calculateColor, linearColor} from "../../shared/utils/color";
import {getDurationStr} from "../../shared/utils/date";
const G = getEngine('canvas');

interface DayRecord {
  list: ScheduleRecord[];
  successCount: number;
  failedCount: number;
  size: number;
  date: string;
  week: number;
  weekday: number;
  [k: string]: any;
}



registerShape('polygon','combine-polygon', {
  draw(cfg, container) {
    if (!cfg.points?.length) {
      return
    }
    const group = container.addGroup();
    const d = cfg.data as DayRecord;
    let fill = '#fafbfc';
    if (d.size) {
      const r = d.failedCount / d.size;
      const x = d.failedCount / (d.failed.max - d.failed.min);
      const c = linearColor('#cf1212', '#d78383', x);
      fill = r > 0 ? r === 1 ? c : `l(90) 0:${cfg.color} ${1-r}:${cfg.color} ${1 - r * .3}:${c} 1:${c}` : cfg.color;
    }
    const attrs: any = {
      stroke: '#fff',
      lineWidth: 1,
      fill,
    };
    const points = cfg.points as Point[];
    const path = [
      ['M', points[0].x, points[0].y],
      ['L', points[1].x, points[1].y],
      ['L', points[2].x, points[2].y],
      ['L', points[3].x, points[3].y],
      ['Z']
    ];
    attrs.path = this.parsePath(path);
    group.addShape('path', {
      attrs
    });
    return group
  }
})

const weekdayNames = ['星期日', '星期一', '星期二', '星期三', '星期四', '星期五', '星期六'];
const getColor = (status) => ['#F04864', '#2FC25B'][status]

@Component({
  selector: 'app-schedule-chart',
  templateUrl: './schedule-chart.component.html',
  styleUrls: ['./schedule-chart.component.less']
})
export class ScheduleChartComponent implements AfterViewInit, OnChanges, OnDestroy {

  dayRecords: DayRecord[] = [];
  chart: Chart;
  activeDay: DayRecord;
  @Input() range: Date[] = [];
  @Input() detailDate: string;
  @Input() data: ScheduleRecord[] = [];
  @ViewChild('chartContainer', {static: false}) chartContainer: ElementRef<HTMLDivElement>;

  constructor() {
  }

  ngAfterViewInit() {
    if (this.data.length && !this.chart) {
      this.loadChart();
    }
  }

  ngOnChanges(changes: SimpleChanges) {
    if (changes.hasOwnProperty('data')) {
      this.loadChart();
    }
  }

  ngOnDestroy() {
    this.chart.destroy();
  }


  loadChart() {
    this.dayRecords = transformDayData(this.data, this.range);
    this.renderDaysChart();
  }

  renderDaysChart() {
    if (!this.chartContainer?.nativeElement) {
      return;
    }
    if (this.chart) {
      this.chart.destroy();
    }
    this.activeDay = null;
    const chart = this.chart = new Chart({
      container: this.chartContainer.nativeElement,
      autoFit: true,
      padding: [30, 16]
    });
    chart.on('plot:click', (ev) => {
      this.activeDay = ev.data?.data;
      this.renderHoursChart()
    });
    chart.data(this.dayRecords || []);
    chart.scale({
      weekday: {
        type: 'cat',
      },
      week: {
        type: 'cat'
      },
      successCount: {
        sync: true
      },
      failedCount: {
        sync: true
      },
      size: {
        sync: true
      },
      date: {
        type: 'cat'
      }
    });

    chart.axis('weekday', {
      position: 'bottom',
      grid: {
        alignTick: false,
        line: {
          style: {
            lineWidth: 1,
            lineDash: null,
            stroke: '#f0f0f0',
          },
        },
      },
      tickLine: null,
      line: null,
      label: {
        // offset: 12,
        style: {
          fontSize: 12,
          fill: '#666',
          textBaseline: 'bottom'
        },
        formatter: (v) => dateMoment().startOf('week').add(v, 'day').format('dddd')
      },
    });
    chart.axis('week', {
      grid: {
        alignTick: false,
        line: {
          style: {
            lineWidth: 1,
            lineDash: null,
            stroke: '#f0f0f0',
          },
        },
      },
      label: null
    });
    chart.legend(false);
    chart.tooltip({
      title: 'date',
      showMarkers: false,
      customContent(title, data) {
        const item = data[0];
        return `
      <div class="g2-tooltip-title"></div>
      <ul class="g2-tooltip-list">
        <li class="g2-tooltip-list-item">
          <span class="g2-tooltip-marker pie" style="background: ${item?.color}"></span>
          <span class="g2-tooltip-name">${title}</span>
          <span class="g2-tooltip-value"></span>
         </li>
         <li class="g2-tooltip-list-item">
          <span class="g2-tooltip-name">成功次数</span>
          <span class="g2-tooltip-value">${item?.data?.successCount || 0}</span>
         </li>
         <li class="g2-tooltip-list-item">
          <span class="g2-tooltip-name">失败次数</span>
          <span class="g2-tooltip-value">${item?.data?.failedCount || 0}</span>
         </li>
      </ul>
      `;
      }
    });

    chart.coordinate().reflect('y');
    chart.polygon().position('weekday*week*date')
      .color('size', '#BAE7FF-#1890FF-#0050B3')
      .shape('combine-polygon')
      .label({
        fields: ['date'],
        callback: (date) => {
          const v = this.dayRecords.find(i => i.date === date);
          return {
            style: {
              fill: v?.size ? '#fff' : '#888'
            }
          }
        }
      })
      .style({
        lineWidth: 1,
        stroke: '#fff',
      });

    chart.interaction('element-active');

    chart.render();
  }

  renderHoursChart() {

    const list = this.activeDay.list || [];
    list.sort((a, b) => a.start - b.start);
    const hours = {};
    const data = list.map((obj) => {
      const hour = dateMoment(obj.start).get('hour');
      const index = hours[hour] = (hours[hour] || 0) + 1;
      return {
        status: obj.status,
        range: [obj.start, obj.end],
        index,
        hour: '' + hour,
        name: obj.name,
        data: obj
      }
    });

    if (this.chart) {
      this.chart.destroy();
    }
    const chart = this.chart = new Chart({
      container: this.chartContainer.nativeElement,
      autoFit: true,
      height: 500,
      padding: [30]
    });

    chart.data(data);

    chart.coordinate().transpose().scale(1, -1);

    chart.scale('range', {
      type: 'time',
      nice: true,
      formatter: (v) => dateMoment(v).format('HH:ss')
    });
    chart.scale('index', {
      type: "cat",
    })
    chart.scale('hour', {
      type: "cat",
      // values: Array(24).fill('').map((_, i) => i)
    })
    chart.axis('hour', {
      grid: {
        line: {
          type: 'line',
          style: {
            stroke: '#eee',
            lineDash: [2, 2]
          }
        }
      }
    })
    chart.axis('range', {
      grid: {
        line: {
          type: 'line',
          style: {
            stroke: '#eee',
            lineDash: [2, 2]
          }
        }
      }
    })

    chart.legend(false);
    chart.interaction('element-active');
    chart
      .interval()
      .position('hour*range')
      .color({
        fields: ['status', 'index'],
        callback: (status) => getColor(status)
      })
      .label({
        fields: ['name'],
        cfg: {
          content: (data) => {
            const group = new G.Group({});
            group.addShape({
              type: 'circle',
              attrs: {
                x: 3,
                y: 6,
                r: 3,
                fill: getColor(data.status),
              },
              record: data.data
            })
            group.addShape({
              type: 'text',
              attrs: {
                x: 10,
                y: 0,
                text: data.name,
                textAlign: 'left',
                textBaseline: 'top',
                fill: '#686868',
              },
              record: data.data
            });
            return group;
          }
        }
      })
      .adjust([
      {
        type: 'dodge',
        marginRatio: 0,
      },
    ]);
    chart.tooltip({
      showMarkers: false,
      shared: true,
      customContent(title, data) {

        const rows = data.map(item => {
          const dates = item?.data?.range.map(i => dateMoment(i));
          const diff = dates.length === 2 ? getDurationStr(dates[1].diff(dates[0]), ['h', 'm', 's']) : '';
          return `
          <li class="g2-tooltip-list-item">
            <span class="g2-tooltip-marker pie" style="background: ${getColor(item?.data?.status)}"></span>
            <span class="g2-tooltip-name">${item?.data?.name}[${item?.data.data.creator}]</span>
            <span class="g2-tooltip-value">${dates?.[0]?.format('YYYY/MM/DD')} ${dates?.map(i => i.format('HH:mm:ss')).join('~')} (${diff})</span>
         </li>
`
        })
        return `
      <div class="g2-tooltip-title">从${title}时开始的任务</div>
      <ul class="g2-tooltip-list">
        ${rows.join('')}
      </ul>
      `;
      }
    });
    chart.on('click', ev => {
      const record = ev.data?.data?.data || ev.target?.cfg?.record as ScheduleRecord;
      console.log(record, ev);
      if (record) {
        window.open('/analysis/dashboard/' + record.id);
      }
    })
    chart.interaction('active-region');
    chart.render();
  }
}


function transformDayData(data: ScheduleRecord[] = [], dateRange?: Date[]): DayRecord[] {
  const dataMap = {};
  const res: DayRecord[] = [];
  for (let i = 0; i < data.length; i++) {
    const datum = data[i];
    const m = dateMoment(datum.start);
    const week = m.get('weeks');
    const weekday = m.get('weekday');
    const date = m.format('YYYY/MM/DD')
    if (!dataMap[date]) {
      dataMap[date] = {week, weekday, date, list: [], size: 0, successCount: 0, failedCount: 0} as DayRecord;
      res.push(dataMap[date]);
    }
    dataMap[date].list.push(datum);
    dataMap[date].size = dataMap[date].list.length;
    if (datum.status) {
      dataMap[date].successCount++;
    } else {
      dataMap[date].failedCount++;
    }
  }
  if (dateRange?.length === 2) {
    const s = dateMoment(dateRange[0]).startOf('week');
    const e = dateMoment(dateRange[1]).endOf('week');
    const l = e.diff(s, 'day') + 1;
    for (let i = 0; i < l; i++) {
      const m = s.clone().add(i, 'day')
      const date = m.format('YYYY/MM/DD');
      if (!dataMap[date]) {
        // const t = Math.random() * 20 | 0
        // const s = Math.random() * t | 0
        res.push(dataMap[date] =
          {week: m.get('weeks'), weekday: m.get('weekday'), date, list: [], size: 0, failedCount: 0, successCount: 0})
      }
    }
  }
  res.sort((a, b) => dateMoment(a.date).valueOf() - dateMoment(b.date).valueOf());
  computeMaxMin(res);
  return res;
}

function computeMaxMin(list: DayRecord[]) {
  const success = {max: -Infinity, min: Infinity};
  const failed = {max: -Infinity, min: Infinity};
  for (let i = 0; i < list.length; i++) {
    const {successCount, failedCount} = list[i];
    list[i].success = success;
    list[i].failed = failed;
    if (successCount > success.max) success.max = successCount;
    if (successCount < success.min) success.min = successCount;
    if (failedCount > failed.max) failed.max = failedCount;
    if (failedCount < failed.min) failed.min = failedCount;
  }
}
