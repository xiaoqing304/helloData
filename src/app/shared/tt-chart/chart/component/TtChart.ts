import EventEmitter from 'events';
import {ChartComponent, ChartConfig, ChartType, DataSource, PathDataSource, TtChartCfg} from "../interface";
import {Line} from "./Line";
import {Bar} from "./Bar";
import {Pie} from "./Pie";
import {Map} from "./Map";
import DataSet from "@antv/data-set";
import {View} from "@antv/data-set/lib/view";
import {createSliceChartConfig, getCanvasElement} from "../utils";
import {Funnel} from "./Funnel";
import {Stair} from "./Stair";
import {Path} from "./Path";
import {Box} from "./Box";
import {NoneChart} from "./NoneChart";

export class TtChart extends EventEmitter {
  private curType: ChartType;
  activeView: ChartComponent;
  container: HTMLElement;
  dataSource: DataSource;
  originHeight: number;
  dataset = new DataSet();
  sliceMap: {[field: string]: View} = {};
  history: TtChartCfg[] = [];

  constructor(
    private config: TtChartCfg
  ) {
    super();
    this.originHeight = config.container.offsetHeight;
    this.init();
  }

  get type() {
    return this.curType;
  }
  set type(v: ChartType) {
    if (this.curType !== v) {
      this.curType = v;
      this.emit('typeChange', v)
    }
  }

  init() {
    const {type, container, dataSource, slice, ...others} = this.config;
    this.type = type;
    this.container = container;
    this.dataSource = dataSource;
    if (slice) {
      this.slice(slice.field, slice.value, slice.type)
      return;
    }
    this.createChart({...this.config})
  }

  private createChart(cfg: TtChartCfg) {
    const {type, container, dataSource, ...others} = cfg;
    this.activeView = createChart(type, container, dataSource, others);
    console.log('%c Create Chart', 'color: #F6BD16;border:1px solid;padding: 2px 6px;', this.activeView, cfg);
    this.history.push(cfg);
    setTimeout(() => {
      this.emit('typeChange', this.type);
    })
  }

  getGChart() {
    return this.activeView.chart;
  }

  render() {
    this.activeView.draw();
  }

  facet(dimensions?: string[] | boolean) {
    this.recoveryHeight();
    this.activeView.destroy();
    const cfg = this.history[this.history.length - 1];
    if (typeof dimensions === "boolean") {
      if (!dimensions) {
        this.createChart({...cfg, facet: false, facetDimension: null});
        this.render();
        return;
      } else {
       dimensions = [];
      }
    }
    this.createChart({...cfg, facet: true, facetDimension: dimensions});
    this.render();
  }

  slice(field: string, fieldValue: any, type?: ChartType) {
    if (!this.sliceMap[field]) {
      this.sliceMap[field] = this.dataset.createView(field).source(this.dataSource.data)
      this.sliceMap[field].transform({
        type: 'partition',
        groupBy: [field],
      })
    }
    this.activeView?.destroy();
    const cfg = createSliceChartConfig(this.dataSource, this.sliceMap[field], field, fieldValue, this.container);
    if (type) cfg.type = type;
    this.type = cfg.type;
    this.createChart({...this.config, ...cfg});
    this.render();
  }

  recoveryHeight() {
    if (this.container.offsetHeight !== this.originHeight) {
      this.container.style.height = this.originHeight + 'px'
      this.activeView.chart.changeSize(this.container.offsetWidth, this.container.offsetHeight)
    }
  }

  transform(type: ChartType) {
    this.type = type;
    this.recoveryHeight();
    this.activeView?.destroy();
    const lastCfg = this.history[this.history.length - 1];
    this.createChart({...lastCfg, type})
    this.render();
  }

  back() {
    if (this.history.length < 2) {
      return;
    }
    this.recoveryHeight();
    this.activeView?.destroy();
    this.history.pop();
    const cfg = this.history.pop();
    this.type = cfg.type;
    this.createChart(cfg);
    this.render();
  }

  reset() {
    this.recoveryHeight();
    this.activeView?.destroy();
    const cfg = this.history[0];
    this.history = [];
    this.type = cfg.type;
    this.createChart(cfg);
    this.render();
  }

  destroy() {
    try {
      this.recoveryHeight();
      this.activeView.destroy();
    } catch (e) {
      console.error(e)
      this.container.childNodes.forEach(v => this.container.removeChild(v))
    }

  }

  resize() {
    if (this.type === 'map') {
      // @ts-ignore;
      this.activeView.resize()
    } else {
      this.activeView.chart.forceFit();
    }
  }
}

export function createChart(
  type: ChartType,
  container: HTMLElement,
  dataSource: DataSource,
  cfg?: ChartConfig
): ChartComponent {
  switch (type) {
    case "line":
      return new Line(container, dataSource, cfg);
    case "bar":
      return new Bar(container, dataSource, cfg);
    case "funnel":
      return new Funnel(container, dataSource, cfg);
    case "stair":
      return new Stair(container, dataSource, cfg);
    case "area":
      return new Line(container, dataSource, {...cfg, showArea: true});
    case 'pie':
      return new Pie(container, dataSource, cfg);
    case 'map':
      return new Map(container, dataSource, {...cfg, mapJSON: cfg.mapJSON});
    case 'path':
      return new Path(container, dataSource as PathDataSource, cfg);
    case 'box':
      return new Box(container, dataSource as PathDataSource, cfg);
    default:
      return new NoneChart(container, dataSource, cfg, type);
  }
}
