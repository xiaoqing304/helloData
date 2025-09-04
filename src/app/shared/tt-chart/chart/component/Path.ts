import {Base} from "./base";
import {ChartConfig, DataSource, PathConfig, PathDataSource, PathLink, PathNode} from "../interface";
import {ChartStrategy} from "../strategy/strategy";
import {createPathData, measureTextWidth, rectToolTip} from "../utils";
import {TooltipOption} from "@antv/g2/lib/interface";
import {formatNumber} from "../../../utils/unit";
import {View} from "@antv/g2";

export class Path extends Base {

  depths: {name: number, x: number}[];
  nodes: PathNode[];
  edges: PathLink[];
  colorMap: {[k: string]: string} = {};
  nodeMap: {[k: string]: PathNode} = {}
  topLinkData: {nodes: PathNode[], links: PathLink[], value: number, rank: number};
  topView: View;
  toolTipOpt: TooltipOption = {
    showMarkers: false,
    shared: true,
    enterable: true,
    customContent: (_, elements) => {
      const el = elements.find(i => i.data.type === 'node') || elements[0];
      // const extra = typeof this.config.tooltipExtraDomStr === 'function' ? this.config.tooltipExtraDomStr(el, elements) : '';
      if (elements.length === 2 && elements.every(i => i.data.type === 'link')) {
        return this.topLinkTooltipRender(elements);
      }
      switch (el?.data?.type) {
        case 'node':
          return this.nodeTooltipRender(el.data);
        case 'link':
          return this.linkTooltipRender(el.data)
        default:
          return ''
      }
    }
  }

  constructor(
    public container: HTMLElement,
    public dataSource: PathDataSource,
    protected config: PathConfig = {},
    strategyCfg?: ChartStrategy
  ) {
    super(container, dataSource, {...config, appendPadding: [0]});
    this.chart.on('customPathHighlight', (topLinkData) => {
      if (this.topView) {
        this.chart.removeView(this.topView)
      }
      this.topLinkData = topLinkData;
      this.renderTopView();
    })
    this.chart.on('clearTopView', () => {
      if (!this.topView) {
        return
      }
      this.chart.removeView(this.topView)
      this.topView = null;
      this.chart.emit('clearCustomPathHighlight');
    })
    this.initData();
  }

  get nameFormat () {
    return this.dataSource.columns?.find(i => i.name === 'name')?.labelFormat ?? (v => v);
  }

  nodeTooltipRender(node: PathNode): string {
    const nameFormat = this.nameFormat;
    const source = node.sourceLinks?.sort(((a, b) => b.value - a.value))
      .map(i => `
      <tr>
        <td>
          <span class="g2-tooltip-marker" style="background: ${this.colorMap[i.source]}"></span>
          <span>${nameFormat(i.source, 'tooltip')}</span>
        </td>
        <td>${formatNumber(i.value)}</td>
        <td>${formatNumber(i.value / node.value * 100)}%</td>
      </tr>
    `);
    const target = node.targetLinks?.sort(((a, b) => b.value - a.value))
      .map(i => `
      <tr>
        <td>
          <span class="g2-tooltip-marker" style="background: ${this.colorMap[i.target]}"></span>
          <span>${nameFormat(i.target, 'tooltip')}</span>
        </td>
        <td>${formatNumber(i.value)}</td>
        <td>${formatNumber(i.value / node.value * 100)}%</td>
      </tr>
    `);
    return `
      <div class="g2-tooltip-title">
        <strong>${nameFormat(node.name, 'tooltip')}</strong>:
        <strong style="margin-left: 20px;">次数：${formatNumber(node.value)}</strong>
        <strong style="margin-left: 20px;">人数：${this.formatTooltipToNumber(node.toolTipValue)}</strong>
      </div>
      <div class="tt-chart-path-tooltip-content">
        ${source?.length ? `<div class="tt-chart-path-tooltip-content-item"><table><tr><th>来源</th><th>次数</th><th>占比</th></tr>${source.join('')}</table></div>` : ''}
        ${target?.length ? `<div class="tt-chart-path-tooltip-content-item"><table><table><tr><th>去向</th><th>次数</th><th>占比</th></tr>${target.join('')}</table></div>` : ''}
      </div>
  `
  }

  linkTooltipRender(link: PathLink): string {
    const nameFormat = this.nameFormat;
    return `
      <div class="g2-tooltip-title">
        <strong>${nameFormat(link.source, 'tooltip')}</strong>
        <span style="color: #c46316;padding: 0 3px;">➪</span>
        <strong>${nameFormat(link.target, 'tooltip')}</strong>:
        <strong style="margin-left: 20px;">次数：${formatNumber(link.value)}</strong>
        <strong style="margin-left: 20px;">人数：${this.formatTooltipToNumber(link?.toolTipValue)}</strong>
      </div>
      <div class="tt-chart-path-tooltip-content">
        <div class="tt-chart-path-tooltip-content-item" style="padding-top: 10px">
          <table>
            <tr>
              <th>
                <span class="g2-tooltip-marker" style="background: ${this.colorMap[link.source]}"></span>
                <span class="g2-tooltip-name">${nameFormat(link.source, 'tooltip')}</span>
              </th>
              <th>占来源</th>
            </tr>
            <tr>
              <td>
                <p>次数：${formatNumber(this.nodeMap[link.source].value)}</p>
                <p>人数：${this.formatTooltipToNumber(this.nodeMap[link.source]?.toolTipValue)}</p>
              </td>
              <td>
                <p>${formatNumber(link.value / this.nodeMap[link.source].value * 100)}%</p>
                <p>${this.formatTooltipToNumber(this.nodeMap[link.source]?.toolTipValue) === '不计算人数' ? '不计算占比' : (this.nodeMap[link.source].toolTipValue  && formatNumber(link.toolTipValue[1] > 0 )) ?  formatNumber(link.toolTipValue[1] / this.nodeMap[link.source].toolTipValue[1] * 100) + '%' : '不计算占比'}</p>
              </td>
            </tr>
          </table>
        </div>
        <div class="tt-chart-path-tooltip-content-item" style="padding-top: 10px">
          <table>
            <tr>
              <th>
                <span class="g2-tooltip-marker" style="background: ${this.colorMap[link.target]}"></span>
                <span class="g2-tooltip-name">${nameFormat(link.target, 'tooltip')}</span>
              </th>
              <th>占去向</th>
            </tr>
            <tr>
              <td>
              <p>次数：${formatNumber(this.nodeMap[link.target].value)}</p>
              <p>人数：${this.formatTooltipToNumber(this.nodeMap[link.target]?.toolTipValue)}</p>
              </td>
              <td>
                <p>${formatNumber(link.value / this.nodeMap[link.target].value * 100)}%</p>
                <p>${this.formatTooltipToNumber(this.nodeMap[link.target]?.toolTipValue) === '不计算人数' ? '不计算占比' : (this.nodeMap[link.target].toolTipValue  && formatNumber(link.toolTipValue[1] > 0 )) ?  formatNumber(link.toolTipValue[1] / this.nodeMap[link.target].toolTipValue[1] * 100) + '%' : '不计算占比'}</p>
              </td>
            </tr>
          </table>
        </div>
      </div>
  `
  }

  topLinkTooltipRender(elements) {
    const [totalLinkData, topLinkData] = elements;
    return `
        <div class="g2-tooltip-title">
          <strong>${this.nameFormat(totalLinkData.data.source, 'tooltip')}</strong>
          <span style="color: #c46316;padding: 0 3px;">➪</span>
          <strong>${this.nameFormat(totalLinkData.data.target, 'tooltip')}</strong>:
          <strong style="margin-left: 20px;">${formatNumber(totalLinkData.data.value)}</strong>
        </div>
        <div class="g2-tooltip-title">
          <strong>TOP${topLinkData.data.rank + 1}路径数: </strong>
          <strong>${formatNumber(topLinkData.data.value)}</strong>;
          占当前路径
          <strong style="margin-left: 20px;">
            ${formatNumber(topLinkData.data.value / totalLinkData.data.value * 100)}%
          </strong>
        </div>

    `
  }

  initData() {
    const {nodes, edges} = createPathData({
      nodes: copyJSON(this.dataSource.data),
      links: copyJSON(this.dataSource.links)
    })
    const colors = nodes.length > 10 ? this.colors20 : this.colors10;
    this.depths = [];
    nodes.sort((a, b) => b.value - a.value).forEach((node, i) => {
      if (!this.depths[node.depth]) {
        this.depths[node.depth] = {x: node.x[0], name: node.depth}
      }
      this.colorMap[node.name] = colors[i % colors.length];
      this.nodeMap[node.name] = node;
    })
    this.nodes = nodes;
    this.edges = edges;
  }

  renderTopView() {
    const {links, value, rank} = this.topLinkData;
    const newLinks = links.map(item => {
      return {
        ...item,
        value,
        rank,
        x: [...item.x],
        y: [
          item.y[0],
          this.calcPos(item.y[0], item.y[1], item.value, value),
          item.y[2],
          this.calcPos(item.y[2], item.y[3], item.value, value),
        ]
      }
    }) as PathLink[];
    this.topView = this.renderEdgeView(newLinks, 'top-link-view');
    this.chart.render(true);
  }

  calcPos(y1, y2, all, val) {
    return y1 - (y1 - y2) / all * val
  }

  renderNodeView(nodes?: PathNode[], id = 'node-view') {
    const nodeView = this.chart.createView({id, padding: [this.config.showDepthName ? 20 : 0, 0, 0, 0]});
    nodeView.data(nodes || this.nodes);
    nodeView
      .polygon()
      .position('x*y') // nodes数据的x、y由layout方法计算得出
      .color('name', (name) => {
        return this.colorMap[name] || this.colors10[0];
      })
      .label('x*name', (x, name) => {
        const isLast = x?.[1] === 1;
        return {
          style: {
            fill: '#545454',
            textAlign: isLast ? 'end' : 'start',
          },
          offsetX: isLast ? -8 : 8,
          content: nodes ? '' : this.nameFormat(name, 'chart'),
        };
      })
      .state({
        inactive: {
          style: {
            opacity: 0.6,
          },
        }
      });
    return nodeView;
  }

  renderEdgeView(edges?: PathLink[], id = 'link-view') {
    const edgeView = this.chart.createView({id, padding: [this.config.showDepthName ? 20 : 0, 0, 0, 0]});
    edgeView.data(edges || this.edges);
    edgeView
      .edge()
      .position('x*y')
      .shape('arc')
      .color('name')
      .style('target*source', (target, source) => {
        const color = edges ? '#ffc814' : `l(0) 0:${this.colorMap[target]} 1:${this.colorMap[source]}`;
        return {
          opacity: edges ? 1 : 0.2,
          lineWidth: 0,
          fill: color,
          stroke: color,
          ...(edges ? {
            shadowBlur: 10,
            shadowColor: '#555',
            shadowOffsetY: 1
          } : {})
        };
      })
      .state({
        active: {
          style: {
            opacity: edges ? 1 : 0.7,
            lineWidth: 0,
          },
        },
        inactive: {
          style: {
            opacity: edges ? 1 : 0.1,
            lineWidth: 0,
          },
        }
      });
    return edgeView
  }

  renderDepthName() {
    const nodeWidth = this.container.offsetWidth * 0.01;
    const view = this.chart.createView({id: 'annotation-view'});
    view.scale({
      x: {sync: true, nice: true, max: 1, min: 0},
      y: {sync: true, nice: true, max: 1, min: 0},
    })
    const depthNameFormat = this.config.depthNameFormat || (v => v);
    view.interval().position('x*y');
    this.depths.forEach((item, index) => {
      const name = depthNameFormat(item.name);
      const w = measureTextWidth(name.toString());
      view.annotation().text({
        content: name, // todo 名称修改 根据名称计算偏移 样式优化等
        offsetY: 10,
        offsetX: index === 0 ? 0 : index === this.depths.length - 1 ? - w : (nodeWidth - w) / 2,
        style: {
          fontWeight: 'bold',
          stroke: '#888',
          fill: '#888',
        },
        position: [item.x, 'max']
      })
    })
  }

  renderView() {
    // @ts-ignore;
    this.chart.nodeMap = this.nodeMap;
    this.chart.legend(false);

    this.chart.tooltip({
      showTitle: false,
      showMarkers: false,
    });

    this.chart.axis(false);

    this.chart.scale({
      x: {sync: true, nice: true},
      y: {sync: true, nice: true},
      source: {sync: 'color'},
      name: {sync: 'color'},
    });
    this.chart.tooltip(this.toolTipOpt);
    this.chart.interaction('custom-select-path-elements');
    if (this.config.showDepthName) {
      this.renderDepthName();
    }
    this.renderEdgeView();
    this.renderNodeView();
  }

  draw(isUpdate?: boolean) {
    this.renderView();
    super.draw(isUpdate);
  }

  formatTooltipToNumber(val){
     if (val && val[1] !== -1) {
      return formatNumber(val[1])
     }else if(!val || val[1] === -1){
       return '不计算人数'
     }
  }
}


function copyJSON(data: any) {
  try {
    return JSON.parse(JSON.stringify(data))
  } catch (e) {
    console.error(e);
    return data
  }
}
