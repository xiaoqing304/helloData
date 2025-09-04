import {Base} from './base';
import {
  ChartConfig,
  Column,
  CUSTOM_EVENT_KEY,
  DataSource,
  FieldPropMap,
  LegendCustomEvent, PropsValuesCfg, RectConfig
} from '../interface';
import {AxisOption, LegendOption, ScaleOption, TooltipOption} from '@antv/g2/lib/interface';
import moment from 'moment';
import {dateMoment, getCanvasElement, getPropFromMap, isNumber, measureTextWidth, timeUnit} from "../utils";
import {CustomLegend} from "./customLegend";
import Geometry from "@antv/g2/lib/geometry/base";
import {View} from "@antv/g2";
import {ChartStrategy} from "../strategy/strategy";
import {useColor20} from "../strategy/common";
import {createStrategy} from "../strategy";
import {formatNumber} from "../../../utils/unit";
import momentTz from 'moment-timezone';


export class RectBase extends Base {
  type: string;
  scaleOpt: { [k: string]: ScaleOption } = {};
  axisOpts: {[k: string]: AxisOption} = {};
  positions: {x: string, y: string}[] = []
  channels = ['shape', 'color', 'size'];
  channelFields: {[channel: string]: string[]} = {};
  faceted = false;
  strategy: ChartStrategy;
  protected channelOpt: {[channel: string]: any};
  protected fieldPropsMap: FieldPropMap;
  protected customLegend: CustomLegend;
  protected toolTipOpt: TooltipOption;
  activeDims: string[] = [];

  constructor(
    public container: HTMLElement,
    public dataSource: DataSource,
    protected config: RectConfig = {},
    strategyCfg?: ChartStrategy | PropsValuesCfg,
  ) {
    super(container, dataSource, config);
    if (strategyCfg instanceof ChartStrategy) {
      this.strategy = strategyCfg;
    } else {
      this.strategy = createStrategy(
        dataSource,
        strategyCfg || {color: this.colors10, shape: ['smooth', 'smooth-dash']},
        {color10: this.colors10, color20: this.colors20},
        config.customPropStrategyCfg
        )
    }

    this.initColumn();
    this.initAxis();
    this.initScale();
    this.initChannel();
    this.chart.interaction('element-active');
    this.chart.interaction('element-highlight');
    this.elementActive();
    const xCol = this.strategy.xColumns[0];
    if (config.slider) {
      if (config.slider.y) {
        this.chart.interaction('custom-y-slider', {show: false, dataSource: this.dataSource, ...config.slider.y});
      }
      if (config.slider.x?.show) {
        this.chart.option('slider', {
          formatter: xCol?.labelFormat || (xCol?.dataType === 'Date' ? v => dateMoment(v).format('YYYY/MM/DD HH:mm:ss') : v => v),
          start: config.slider.x.start,
          end: config.slider.x.end
        });
      }
    }
  }

  initScale() {
    this.dataSource.columns.forEach(i => {
      const desc =  i.state?.desc || ''
      if (i.dataType === 'Linear') {
        this.scaleOpt[i.name] = {
          alias: (i.alias || i.name) + desc,
          nice: true,
        };
      } else {
        this.scaleOpt[i.name] = {
          alias: (i.alias || i.name) + desc,
          type: 'cat',
        };
      }
      if (this.strategy.yColumns.includes(i) && this.config.chartStyle?.yAxis) {
        const {min, max} = this.config.chartStyle.yAxis;
        this.scaleOpt[i.name].minLimit = isNumber(min) ? min : null
        this.scaleOpt[i.name].maxLimit = isNumber(max) ? max : null
      }
    });
  }

  initAxis() {
    const xCols = this.strategy.xColumns;
    const yCols = this.strategy.yColumns;
    const opts = this.axisOpts = this.axisOpts || {};
    const positions = this.positions = [];
    xCols.forEach(xCol => {
      opts[xCol.name] = this.getAxisCfg(xCol)
      yCols.forEach((yCol, index) => {
        positions.push({x: xCol.name, y: yCol.name})
        opts[yCol.name] = this.getAxisCfg(yCol, yCols.length > 1 ? {} : null,index > 0);
      })
    })
  }

  getAxisCfg(col: Column, titleCfg?: any, disableGrid?: boolean) {
    let cfg: AxisOption;
    if (col.labelFormat) {
      cfg = {
        label: {
          formatter(v) {
            return col.labelFormat(v, 'chart');
          }
        }
      }
    } else if (col.dataType === 'Date') {
      cfg = {
        label: {
          formatter: (val, data, idx) => {
            return this.dateLabel(val, data, idx, col)
          }
        },
      };
    } else {
      cfg = {}
    }
    if (titleCfg) {
      cfg.title = titleCfg;
    }
    if (disableGrid) {
      cfg.grid = null;
      cfg.position = 'right';
    }
    return cfg
  }

  dateLabel(val, data, idx, i) {
    const dataItem = this.partition[Object.keys(this.partition)[0]] || this.dataSource.data;
    const diff = this.dataSource.resolution;
    const current = dateMoment(val);
    if (this.config.xAxisTimeBase === 'start') {
      current.subtract(diff);
    }
    if (diff >= timeUnit('year')) {
      // return current.format('YYYY')
      return momentTz.tz(current,this.dataSource.timezone).format('YYYY')
    } else if (diff >= timeUnit('month')) {
      return momentTz.tz(current,this.dataSource.timezone).format('YYYY-MM')
      // return current.format('YYYY-MM')
    } else if (diff >= timeUnit('day')) {
      if (dataItem[idx - 1] && !dateMoment(dataItem[idx - 1][i.name]).isSame(current, 'month')) {
        return momentTz.tz(current,this.dataSource.timezone).format('YYYY-MM')
        // return current.format('YYYY-MM')
      } else {
        return momentTz.tz(current,this.dataSource.timezone).format('MM-DD')
        // return current.format('MM-DD')
      }
    } else {
      if (dataItem[idx - 1] && !dateMoment(dataItem[idx - 1][i.name]).isSame(current, 'day')) {
        return momentTz.tz(current,this.dataSource.timezone).format('MM-DD')
        // return current.format('MM-DD');
      } else {
        return momentTz.tz(current,this.dataSource.timezone).format('HH:mm')
        // return current.format('HH:mm');
      }
    }
  }

  initChannel() {
    let count = 0;
    this.strategy.dimensions.map(item => {
      const channel = item.channel && this.channels.includes(item.channel) ? item.channel : this.channels[count++ % this.channels.length];
      this.channelFields[channel] = this.channelFields[channel] || [];
      this.channelFields[channel].push(item.name);
    });
  }

  elementActive() {
    this.chart.on('element:statechange', (ev) => {
      const intervalElement = ev.target.get('element');
      const data = intervalElement.getModel().data; // 单条数据
      const { element, state, stateStatus } = ev.gEvent.originalEvent;
      const dataItem = Array.isArray(data) ? data[0] : data;
      if (state === 'active' && stateStatus && dataItem && Object.keys(dataItem).length) {
        this.activeDims = this.strategy.dimensions.map(k => String(dataItem[k.name]));
        const y = intervalElement.geometry.customOption?.yAxis
        if (this.strategy.yColumns.length > 1 && y) {
          this.activeDims.push(String(y))
        }
      }
      if (state === 'active' && !stateStatus) {
        this.activeDims = [];
      }
    });
  }

  getStyle(channel: string, fieldsValue: {[k: string]: any}, index?: number) {
    let res;
    if (this.strategy.channelStrategy[channel]) {
      res = this.strategy.channelStrategy[channel](fieldsValue, fieldsValue?.yAxis)
    }
    if (!res) {
      res = channel === 'color' ? this.colors10[0] : this.channelOpt[channel].values[0];
    }
    return res;
  }

  facet(dimensions?: string[], facetCfg?: { [k: string]: any }) {
    if (this.strategy.yColumns.length > 1) {
      this.doubleYFacet(dimensions)
      return
    }
    this.chart.clear();
    this.faceted = true;
    const fields = dimensions?.length ? dimensions : this.strategy.dimensions.map(i => i.name);
    const col = this.type === 'funnel' ? this.strategy.xColumns[0] : this.strategy.yColumns[0];
    let valStr: string;
    if (col.dataType === 'Linear') {
      const val = Math.max(...this.dataSource.data.map(i => i[col.name]))
      valStr = col.labelFormat ? col.labelFormat(val, 'chart') : formatNumber(val);
    } else {
      valStr = this.dataSource.data.map(i => i[col.name]).reduce((res, item) => {
        const v = col.labelFormat ? col.labelFormat(item, 'chart') : item;
        return v?.length > res.length ? v : res;
      }, '')
    }
    const left = measureTextWidth(valStr) + 24;
    // @ts-ignore
    this.chart.facet('tt-facet', {
      chartType: this.type,
      isTranspose: false,
      fields,
      fieldsValues: this.fieldsValues,
      columnData: this.dataSource.columns,
      viewMinHeight: 250,
      wrapEl: this.container,
      cols: 2,
      // @ts-ignore
      padding: [40, 20, 40, left],
      eachView: (view, data) => {
        const geos = this.renderView(view);
        this.renderChannel(geos);
        view.legend(false);
      },
      title: {
        offsetY: -5,
        style: {
          fill: '#787878',
          fontWeight: 'bold',
        }
      },
      ...facetCfg
    });
    // this.customLegend.hideLegend();
    this.renderComponents();
    super.draw();
  }

  doubleYFacet(dimensions: string[]) {
    this.chart.clear();
    this.faceted = true;
    const fields = dimensions?.length ? dimensions : this.strategy.dimensions.filter(i => !i.axis).map(i => i.name);
    // @ts-ignore
    this.chart.facet('tt-2y-facet', {
      fields,
      fieldsValues: this.fieldsValues,
      columnData: this.dataSource.columns,
      viewMinHeight: 200,
      wrapEl: this.container,
      padding: 20,
      eachView: (view, obj) => {
        const geos = this.renderView(view, this.strategy.xColumns[0].name + '*' + obj.yCol.name)
        if (this.positions.length > 1) {
          geos.forEach(geo => geo.customInfo({yAxis: obj.yCol.name}))
        }
        this.renderChannel(geos);
        this.renderComponents(view);
        view.legend(false);
      },
    });
    super.draw();
  }

  protected renderChannel(geometries: Geometry[]) {
    geometries.forEach(geo => {
      // @ts-ignore
      const yAxis = geo.customOption?.yAxis
      Object.keys(this.strategy.channel).forEach(key => {
        let fields = this.strategy.channel[key];
        if (!fields?.length) {
          geo[key](this.strategy.channelStrategy[key]())
        } else {
          geo[key]({
            fields,
            callback: (...args) => {
              const data = fields?.reduce((res, k, i) => ({...res, [k]: args[i]}), {})
              return this.strategy.channelStrategy[key](data, yAxis)
            }
          })
        }
      })
    })
  }
  protected renderView(view: View, position?: string): Geometry[] {
    // 需要继承的子类实现
    return []
  }
  protected renderComponents(view?: View) {
    this.scale();
    this.axis(view);
    this.chart.tooltip(this.toolTipOpt);
    this.chart.data(this.dataSource.data);
  }

  scale(view?: View) {
    (view || this.chart).scale(this.scaleOpt);
  }

  axis(view?: View) {
    Object.keys(this.axisOpts).forEach(k => {
      // @ts-ignore
      const opt = {...this.axisOpts[k]};
      if (this.faceted) {
        delete opt.grid
      }
      (view || this.chart).axis(k, opt);
    })
  }

  draw() {
    if (this.positions.length > 1) {
      this.positions.forEach(k => {
        const view = this.chart.createView({padding: [20, 70, 20, 40]});
        const geos = this.renderView(view, `${k.x}*${k.y}`)
        if (this.positions.length > 1) {
          geos.forEach(geo => geo.customInfo({yAxis: k.y}))
        }
        this.renderChannel(geos);
        this.renderComponents(view);
        view.legend(false);
        view.data(this.dataSource.data);
      })
    } else {
      const geos = this.renderView(this.chart);
      this.renderChannel(geos);
      this.renderComponents();
    }
    super.draw();
  }


}


