import {DataSource, FieldPropMap, MapConfig} from '../interface';
import {RectBase} from './RectBase';
import {AdjustOption, MarkerCfg, TooltipOption} from '@antv/g2/lib/interface';
import {CustomLegend} from "./customLegend";
import {createFieldPropMap, geoMapToolTip} from "../utils";
import {ChartStrategy} from "../strategy/strategy";
import {View} from "@antv/g2";
import debounce from 'lodash/debounce'

export class Map extends RectBase {
  type = 'map'
  strategy: ChartStrategy;
  customLegend: CustomLegend;
  fieldPropsMap: FieldPropMap;
  adjustOpt: AdjustOption[] = [];
  channelOpt: {[channel: string]: any} = {
    color: {
      // values: this.colors10
    },
    shape: {
      values: ['rect', 'light-rect']
    }
  };
  appendPadding: number[] = [10]

  toolTipOpt: TooltipOption = {
    showMarkers: false,
    shared: false,
    customContent: (title, data) => {
      return geoMapToolTip(data, this)
    }
  }
  private mapData: any;
  private dataList: any;

  constructor(
    public container: HTMLElement,
    public dataSource: DataSource,
    protected config: MapConfig,
    customStrategy?: ChartStrategy
  ) {
    super(container, dataSource, {...config, padding: [0, 5, 20, 5], appendPadding: [0, 0]}, customStrategy || {shape: ['rect', 'light-rect']});
    this.appendPadding = calculateMapPadding(container)
    this.fieldPropsMap = createFieldPropMap(this.dimensionValues, this.channelFields, this.channelOpt, this.chart);
    this.customLegend = new CustomLegend(this, this.lineMarkerFn);
    this.initAdjust();
    this.initMapData();
    window.addEventListener('resize', this.listenWindowResize)
  }

  listenWindowResize = debounce(() => {
    this.resize();
  }, 400)

  lineMarkerFn = (fieldsValue: {[k: string]: any}, index: number): MarkerCfg => {
    const color = this.getStyle('color', fieldsValue, index);
    const shape = this.getStyle('shape', fieldsValue, index);
    return {
      symbol: 'square',
      style: {
        fill:  color,
        stroke: color,
        fillOpacity: shape === 'light-rect' ? .4 : 1,
        lineWidth: 1,
        lineDash: shape === 'light-rect' ? [1, 1] : [],
      }
    }
  }
  initAdjust() {
    this.adjustOpt = this.strategy.dimensions.map(i => {
      if (!i.stack) {
        return {
          type: 'dodge',
          dodgeBy: i.name,
          marginRatio: 0
        }
      } else {
        return {
          type: 'stack'
        }
      }
    });
    this.adjustOpt.sort((a, b) => a.type === 'dodge' ? -1 : 1);
  }

  initMapData() {
    const worldMap = this.dataSet.createView('back')
      .source(this.config.mapJSON, {
        type: 'GeoJSON'
      });
    this.mapData = worldMap.rows;
    const y = this.strategy.yColumns[0].name;
    const x = this.strategy.xColumns[0].name;
    this.dataList = this.dataSet.createView('p')
      .source(this.dataSource.data.filter(i => this.mapData.find(ii => ii.name === i[x])))
      .transform({
        geoDataView: worldMap,
        field: x,
        type: 'geo.region',
        as: ['longitude', 'latitude']
      }).rows.sort((a, b) => b[y] - a[y]);
  }

  scale(view?: View) {
    this.chart.scale({
      ...this.scaleOpt,
      longitude: {
        sync: true
      },
      latitude: {
        sync: true
      }
    });
  }

  protected renderView() {
    const view = this.chart.createView({padding: "auto", appendPadding: this.appendPadding});
    view.data(this.dataList);
    const geometry = view.polygon()
      .position('longitude*latitude')
      .color(this.strategy.yColumns[0].name, ['#c7e2ff', '#1b74da'].join('-'))
      .size(this.strategy.yColumns[0].name)
      .label({
        fields: [this.strategy.xColumns[0].name],
        cfg:  {
          layout: {
            type: 'fixed-overlap'
          },
          style: {
            fill: '#383639'
          }
        }
      })
      .style({
        fillOpacity: 0.85,
        blur: 500 / 15
      })
      .animate({
        leave: {
          animation: 'fade-out'
        }
      });
    this.chart.legend({offsetY: 10})
    view.axis(false);
    view.interaction('custom-group-highlight');
    return [geometry]
  }

  protected renderComponents(view?: View) {
    this.scale();
    this.chart.axis(false)
    this.chart.tooltip(this.toolTipOpt);
    // this.chart.data(this.dataSource.data);
  }

  renderMapBackground() {
    const worldMapView = this.chart.createView({padding: "auto", appendPadding: this.appendPadding});
    worldMapView.data(this.mapData);
    worldMapView.axis(false);
    worldMapView.polygon().position('longitude*latitude').style({
      fill: '#fff',
      stroke: '#ccc',
      lineWidth: 1
    });
  }

  renderTopNBar(n = 10) {
    n = this.dataList.length < n ? this.dataList.length : n;
    if (!n) return;
    const view = this.chart.createView({padding: "auto", appendPadding: [this.container.offsetHeight - (n * 16 + 20), this.container.offsetWidth - 100, 0, 0]});
    const x = this.strategy.xColumns[0].name;
    const y = this.strategy.yColumns[0].name;
    const pos = `${x}*${y}`;
    view.data(this.dataList.slice(0, n));
    view.coordinate().transpose().scale(1, -1);
    view.axis(y, {
      grid: null,
      line: null,
      label: null,
    })
    view.interval().position(pos);
    view.annotation().text({content: 'TOP ' + n, position: ['min', 'min'], offsetY: -20, style: {fill: '#888', fontWeight: 'bold'}})
    view.interaction('custom-group-highlight');
  }

  facet(dimensions?: string[]) {
    this.chart.removeInteraction('active-region');
    super.facet(dimensions);
  }

  draw() {
    this.renderMapBackground();
    this.renderView();
    this.renderTopNBar();
    this.renderComponents();
    this.chart.render();
    if (this.config.facet) {
      this.facet(this.config.facetDimension)
    }
  }

  resize() {
    this.chart.forceFit();
    this.chart.clear();
    this.appendPadding = calculateMapPadding(this.container);
    this.draw();
  }

  destroy() {
    this.customLegend.destroy();
    window.removeEventListener('resize', this.listenWindowResize)
    super.destroy();
  }
}


function calculateMapPadding(container: HTMLElement, scale: number = 1.1, defaultPadding: number = 10) {
  const w = container.offsetWidth;
  const h = container.offsetHeight;
  let wP = defaultPadding;
  let hP = defaultPadding;
  if (w / h > scale) {
    wP = (w - (h - 10) * scale) / 2;
  } else {
    hP = (h - (w - 10) / scale) / 2;
  }
  return [hP, wP]
}
