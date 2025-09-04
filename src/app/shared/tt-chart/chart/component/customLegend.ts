import {Chart} from "@antv/g2";
import {cartesian} from "../utils";
import {ChartType, CUSTOM_EVENT_KEY, LegendCustomEvent} from "../interface";
import {LegendCfg, LegendOption, MarkerCfg} from "@antv/g2/lib/interface";
import {RectBase} from "./RectBase";
import pick from 'lodash/pick'
import {ShapeAttrs} from "@antv/g2/lib/dependents";

export class CustomLegend {
  legendBtns: HTMLElement;
  legendElements: HTMLElement;
  legendOpt: LegendCfg;
  g2Chart: Chart;
  container: HTMLElement;
  visible = true;
  private useScroll: boolean = false

  constructor(
    private chart: RectBase,
    private markerCallback: (fieldsValue: {[k: string]: any}, index: number) => MarkerCfg,
    private chartType?: ChartType,
  ) {
    // @ts-ignore todo
    this.useScroll = !!chart.config.scrollLegend;
    this.g2Chart = chart.chart;
    this.container = chart.container;
    this.initLegend();
  }

  getPureDimColumn() {
    const dataSource = this.chart.dataSource;
    const {dimensions, yColumns, xColumns} = this.chart.strategy;
    if (this.chartType === 'pie') {
      return [...xColumns];
    }
    const columns = dimensions.some(i => dataSource.columnValues[i.name].length > 1) || yColumns.length > 1 ?
      dimensions.filter(i => dataSource.columnValues[i.name].length > 1) : dimensions;
    if (this.chart.strategy?.yColumns.length > 1) {
      columns.unshift({name: 'yAxis', type: 'Dimension', dataType: 'Category', labelFormat: (val) => {
         const col = this.chart.strategy.yColumns.find(i => i.name === String(val));
         return col ? col.alias || col.name : val;
        }})
    }
    return columns;
  }

  private initLegend() {
    const columns = this.getPureDimColumn();
    const dimensions = columns.map(i => i.name);
    const createKey = record => dimensions.map((key) => key + '-' + record[key]).join('-');
    const exist: {[k: string]: any[]} = {};
    this.chart.dataSource.data.forEach(record => {
      const key = createKey(record);
      if (!exist[key]) {
        exist[key] = dimensions.map(i => record[i]);
      }
    });
    // const colValues = columns.map(i => this.chart.dataSource.columnValues[i.name]);
    console.log(this.container.offsetWidth);
    this.legendOpt = {
      custom: true,
      flipPage: this.useScroll,
      itemSpacing: 10,
      maxItemWidth: 200,
      maxWidth: this.container.offsetWidth - 30,
      items: Object.values(exist)
        .map((values, i) => {
          const fieldsValues = {}
          const fields = columns.map((i, idx) => {
            fieldsValues[i.name] = values[idx]
            return i.name
          });
          const marker = this.markerCallback(fieldsValues, i);
          const name = values.map((dimV, idx) => columns[idx].labelFormat ?
            columns[idx].labelFormat(dimV) : dimV).join(' ')
          return {
            id: values.join('-'),
            value: {fields, values},
            name,
            marker
          }
        })
    };
    this.g2Chart.removeInteraction('legend-active')
    this.g2Chart.removeInteraction('legend-filter')
    this.g2Chart.interaction('custom-legend-highlight')
    this.g2Chart.interaction('custom-legend-filter')
    if (this.legendOpt.items.length > 4) {
      this.createCustomLegendBtn()
    }
    // this.createLegendElements();
    // window.removeEventListener('resize', this.onResize);
  }

  private createCustomLegendBtn() {
    const btnWrap = document.createElement('div');
    btnWrap.className = 'tt-legend-btn-wrap';
    btnWrap.innerHTML = `
        <div class="tt-legend-btn-item tt-border-btn" ${CUSTOM_EVENT_KEY}="${LegendCustomEvent.Reverse}">反选</div>
        <div class="tt-legend-btn-item tt-border-btn" ${CUSTOM_EVENT_KEY}="${LegendCustomEvent.All}">全选</div>
    `
    this.container.style.position = 'relative'
    this.legendBtns = btnWrap;
    this.container.appendChild(btnWrap);
    this.legendBtns.addEventListener('click', this.clickBtns)
    this.g2Chart.on('afterpaint', this.updateBtnPosition)
  }

  // todo 自定义图例元素 支持自定义的展示区域大小及滚动
  // private createLegendElements() {
  //   // @ts-ignore
  //   const htmlStr = this.legendOpt.items.reduce((res, item) => {
  //     return res + `<div class="tt-legend-element" ${CUSTOM_EVENT_KEY}="${item.id}">
  //         <i class="tt-legend-element-marker" style="color: ${item.marker.color}"></i>
  //         ${item.name}
  //       </div>`
  //   }, '')
  //   const wrap = document.createElement('div');
  //   wrap.className = 'tt-legend-elements-wrap';
  //   wrap.innerHTML = htmlStr;
  //   this.container.appendChild(wrap);
  //   this.legendElements = wrap;
  // }

  private clickBtns = ev => {
    ev.stopPropagation();
    const target = ev.target as HTMLElement;
    const eventType = target.getAttribute(CUSTOM_EVENT_KEY)
    if (eventType) {
      this.g2Chart.emit('legend:click', {[CUSTOM_EVENT_KEY]: eventType})
    }
  }

  private hideButtons() {
    if (this.legendBtns) {
      this.legendBtns.style.display = 'none'
    }
  }
  private showButtons() {
    if (this.legendBtns) {
      this.legendBtns.style.display = 'block'
    }
  }

  public hideLegend() {
    this.visible = false
    this.hideButtons();
    this.g2Chart.legend(false)
    setTimeout(() => {
      this.g2Chart.render(true);
    })
  }

  public drawLegend() {
    if (!this.visible) {
      this.visible = true;
      this.showButtons();
    }

    if (this.legendOpt.items.length > 4) {
      this.legendOpt.maxWidth = this.container.offsetWidth - 180
    }

    // @ts-ignore;
    if (this.legendOpt?.items?.length > 1) {
      this.g2Chart.legend(this.legendOpt);
    } else {
      this.g2Chart.legend(false);
    }
    setTimeout(() => {
      this.g2Chart.render(true);
    })
  }

  public updateBtnPosition = () => {
    if (!this.visible) {
      return;
    }
    const legend = this.g2Chart.getComponents().find(i => i.type === 'legend').component
    const {x, y, width} = legend.getBBox();
    this.legendBtns.style.top = y - 3 + 'px';
    this.legendBtns.style.left = x + width + 10 + 'px';
  }

  public destroy() {
    if (this.legendBtns) {
      this.g2Chart.off('afterpaint', this.updateBtnPosition);
      this.legendBtns.removeEventListener('click', this.clickBtns);
      this.legendBtns.remove();
      this.legendBtns = null;
    }
  }
}
