import {ChartType, DataSource, DataType, FieldPropMap, PathData, TtChartCfg} from './interface';
import {View} from "@antv/data-set/lib/view";
import moment, {Moment} from "moment";
import {formatNumber} from "../../utils/unit";
import {Chart} from "@antv/g2";
import {ChartStrategy} from "./strategy/strategy";
import DataSet from "@antv/data-set";
import './sankey-transform';
import {Box} from "./component/Box";
import momentTz from 'moment-timezone';

moment.locale('zh-CN');
export function isLinearType(type: DataType): boolean {
  return ['Linear', 'Date'].includes(type);
}


export function createNameImage(
  name: string, w: number, h: number,
  cfg?: { font?: string, color?: string, margin?: number, fontSize?: number, a?: number, background?: string }
) {
  return new Promise<{ base64: string, cvs: HTMLCanvasElement }>((resolve, reject) => {
    const {margin = 40, fontSize = 30, a = Math.PI / 4, font = null, color = '#efefef', background = '#fff'} = cfg || {};
    const cos = Math.cos(a);
    const sin = Math.sin(a)
    const width = w * cos + h * sin;
    const height = w * sin + h * cos;
    const cvs = document.createElement('canvas');
    const ctx = cvs.getContext('2d');
    cvs.width = w;
    cvs.height = h;
    cvs.style.width = w + 'px';
    cvs.style.height = h + 'px';
    ctx.fillStyle = background;
    ctx.fillRect(0, 0, w, h)
    ctx.textBaseline = 'top';
    ctx.font = font || 'sans-serif ' + fontSize + 'px';
    const itemW = ctx.measureText(name).width + margin;
    const itemH = fontSize + margin;
    ctx.translate(-h * sin * cos, h * sin * sin)
    ctx.rotate(-a);
    ctx.fillStyle = color;
    for (let i = 0; i < width / itemW; i++) {
      for (let j = 0; j < height / itemH; j++) {
        ctx.fillText(name, i * itemW + margin / 2, j * itemH + margin / 2);
      }
    }
    resolve({
      base64: cvs.toDataURL(),
      cvs
    });
    // cvs.toBlob((blob) => {
    //   resolve(URL.createObjectURL(blob));
    // });
  });
}

/**
 * 笛卡尔集
 * 输入[[1, 2], ['a', 'b']]
 * 输出[[1, 'a'], [1, 'b'], [2, 'a'], [2, 'b']]
 * @param arr
 */
export function cartesian(arr: any[][]): any[][] {
  return Array.prototype.reduce.call(arr, (a, b) => {
    const ret = [];
    a.forEach((i) => {
      b.forEach((j) => {
        ret.push(i.concat([j]));
      });
    });
    return ret;
  }, [[]]);
}


export function getPropFromMap(map: FieldPropMap, channel: string, fieldValue) {
  const {field, propMap} = map[channel] || {};
  return propMap?.[fieldValue[field]];
}

export function createFieldPropMap(dimensionValues, channelFields, channelOpt, chart) {
  const totalCount = Math.max(...(channelFields?.color?.map(k => dimensionValues[k].length) || [0]));
  return Object.keys(dimensionValues).reduce((res, field, i, arr) => {
    const channel = Object.keys(channelFields).find(channel => channelFields[channel].includes(field))
    if (!channel) return res;
    const propMap = {}
    res[channel] = {field, propMap}
    if(dimensionValues[field]) {
      dimensionValues[field].forEach((v, i) => {
        let props = channelOpt[channel]?.values;
        if (channel === 'color' && !props?.length) {
          props = chart.getTheme()[totalCount > 10 ? 'colors20' : 'colors10'];
        }
        propMap[v] = props[i % props.length]
      })
    }

    return res
  }, {})
}

export function getFieldsValues(dataSource: DataSource, fields?: string[]): { [k: string]: any[] } {
  if (!fields?.length) {
    fields = dataSource.columns.map(i => i.name)
  }
  const res = {}
  dataSource.data.forEach(i => {
    fields.forEach(k => {
      res[k] = res[k] || [];
      if (!res[k].includes(i[k])) {
        res[k].push(i[k])
      }
    })
  })
  return res
}

export function createSliceChartConfig(originDataSource: DataSource, dataView: View, field: string, fieldValue: any, container: HTMLElement): TtChartCfg {
  const data = dataView.rows[`_${fieldValue}`] as Record<string, any>[];
  const columns = originDataSource.columns.filter(i => i.name !== field);
  const dataSource: DataSource = {...originDataSource, columns, data};
  const dimCols = columns.filter(i => i.type === 'Dimension' && !i.axis);
  let type: ChartType;
  const stackColumn = dimCols.find(i => i.stack);
  const funnelCol = columns.find(i => i.name === 'dim_stable');
  let xCol;
  if (funnelCol) {
    xCol = funnelCol;
    type = 'funnel';
  } else if (dimCols.length && stackColumn) {
    xCol = stackColumn;
    type = 'pie'
  } else {
    if (dimCols.length) {
      xCol = dimCols[0];
    }
    type = 'bar'
  }
  if (xCol) {
    columns.splice(columns.indexOf(xCol), 1, {...xCol, axis: 'x'})
  }
  for (let i = 0; i < columns.length; i++) {
    if (dataSource.columnValues[columns[i].name].length <= 1) {
      dataSource.columns.splice(i, 1);
      i--;
    }
  }
  if (!columns.some(i => i.axis === 'x')) {
    columns.push(originDataSource.columns.find(i => i.name === field));
  }
  return {
    type,
    dataSource,
    container
  }
}

export function timeUnit(key: 'day' | 'month' | 'year'): number {
  const day = 3600 * 24 * 1000;
  return ({
    day,
    month: day * 30,
    year: day * 365
  })[key] || 0
}

export function dateMoment(date?: any) {
  if (typeof date === 'number' || date instanceof Date) {
    return moment(date)
  } else if (typeof date === 'string') {
    if (/^\d+$/.test(date)) {
      return moment(+date)
    } else {
      return moment(date)
    }
  } else {
    return moment()
  }
}

export function boxTooltip(title: string, data: any[], chart: Box) {
  const customToolTip = chart.config?.customToolTip;
  if (customToolTip) {
    return customToolTip(title, data, chart);
  }
  const {yColumns, xColumns, dimensions} = chart.strategy as ChartStrategy;
  const y = yColumns[0].name;
  const xColumn = xColumns[0];
  if (chart.config.titleFormatter) {
    title = chart.config.titleFormatter.call(this, title, xColumn, chart.partition[Object.keys(chart.partition)[0]])
  } else {
    title = xColumn.labelFormat ? xColumn.labelFormat(title) :
      xColumn.dataType === 'Date' ? dateMoment(title).format('YYYY/MM/DD HH:mm') : title;
  }
  let dataStr = '';
  const recordsStr: {[k: string]: string[]} = {}
  data.forEach(item => {
    const values = item.data[y];
    const isActive = dimensions.every(i => {
      const active = chart.activeDims.includes(String(item.data[i.name]));
      if (yColumns.length > 1) {
        return active && chart.activeDims.includes(y)
      } else {
        return active
      }
    });
    const className = chart.activeDims.length ? isActive ? 'active' : 'not-active' : '';
    recordsStr[item.color] = recordsStr[item.color] || [];
    if (Array.isArray(values)) {
      values.forEach((value, i) => {
        const name = chart.percentileNames[i];
        recordsStr[item.color].push(`<li class="g2-tooltip-list-item ${className}">
            <span class="g2-tooltip-marker ${chart.type} ${item.mappingData?.shape}" style="background: ${item.color}"></span>
            <span class="g2-tooltip-name">${name}</span><span class="g2-tooltip-value">${formatNumber(value)}</span>
          </li>
          `)
      })
    } else if (item.data._pointIndex >= 0) {
      recordsStr[item.color].push(`<li class="g2-tooltip-list-item ${className}">
            <span class="g2-tooltip-marker ${chart.type} ${item.mappingData?.shape}" style="background: ${item.color}"></span>
            <span class="g2-tooltip-name">${ chart.percentileNames[item.data._pointIndex] || ''}</span><span class="g2-tooltip-value">${formatNumber(values)}</span>
          </li>
          `);
    }
  })
  return `
      <div class="g2-tooltip-title">${title}</div>
      <ul class="g2-tooltip-list">
        ${Object.keys(recordsStr).reduce((res, k) => res + recordsStr[k].join(''), '')}
      </ul>
      `;
}

export function rectToolTip(title: string, data: any[], chart) {
  const customToolTip = chart.config?.customToolTip;
  if (customToolTip) {
    return customToolTip(title, data, chart);
  }
  const {yColumns, xColumns, dimensions} = chart.strategy as ChartStrategy;
  const dataSource = chart.dataSource as DataSource;
  const tooltipExtraDomStr = chart.config?.tooltipExtraDomStr;
  const xColumn = xColumns[0];
  const timezone = chart.dataSource.timezone
  const isUTC8 = timezone === 'Asia/Shanghai'
  const timeOffset = momentTz.tz(timezone).format('Z')
  if (xColumn.type === 'Dimension' && data[0]) {
    const end = dateMoment(data[0]?.data?.time);
    title = isUTC8 ?  dateMoment(end.valueOf() - dataSource.timeWindow).format('YYYY/MM/DD HH:mm') + ' ~ ' +
      end.format('YYYY/MM/DD HH:mm') : momentTz.tz(end.valueOf() - dataSource.timeWindow,timezone).format(`YYYY/MM/DD HH:mm`) + ' ~ ' +
      momentTz.tz(end.valueOf(),timezone).format(`YYYY/MM/DD HH:mm 【 UTC${timeOffset} 】`);
  } else if (xColumn) {
    if (chart.config.titleFormatter) {
      title = chart.config.titleFormatter.call(this, title, xColumn, chart.partition[Object.keys(chart.partition)[0]],timezone)
    } else {
      title = xColumn.labelFormat ? xColumn.labelFormat(title, 'tooltip') :
        xColumn.dataType === 'Date' ? (isUTC8 ? dateMoment(title).format('YYYY/MM/DD HH:mm') : momentTz.tz(title,timezone).format(`YYYY/MM/DD HH:mm`)) : (isUTC8 ? title : momentTz.tz(title,timezone).format(`YYYY/MM/DD HH:mm 【 UTC${timeOffset} 】`));
    }
  }
  const visibleDims = dimensions.some(i => dataSource.columnValues[i.name].length > 1) || yColumns.length > 1 ?
    dimensions.filter(i => dataSource.columnValues[i.name].length > 1) : [...dimensions];
  if (xColumn.type === "Dimension") {
    visibleDims.push(xColumn);
  }
  let hasChainRatio = false;
  const dataStr = data
    .sort((a, b) => b.value - a.value)
    .map((item, idx) => {
    const yCol = yColumns.find(i => String(item.data[i.name]) === item.value) || yColumns[0];
    const name = (yColumns.length > 1 ? (yCol.alias || yCol.name) + ' ' : '')
      + visibleDims.map(k => k.labelFormat ? k.labelFormat(item.data[k.name], 'tooltip', item.data) : item.data[k.name]).join(' ');
    let value = yCol.labelFormat ? yCol.labelFormat(item.data[yCol.name], 'tooltip', item.data) : formatNumber(item.data[yCol.name]);
    if (yCol.state?.hasOrigin) {
      value = `${formatNumber(item.data['_origin_' + yCol.name] || 0)} (${value})`
    }

    const isActive = dimensions.every(i => {
      const active = chart.activeDims.includes(String(item.data[i.name]));
      if (yColumns.length > 1) {
        return active && chart.activeDims.includes(yCol.name)
      } else {
        return active
      }
    });
    let chainRatio = '';
    if (chart.config.showChainRatio) {
      const prevTime = item.data[xColumn.name] - dataSource.resolution;
      const prevData = dataSource.data.find(record => dimensions.every(col => record[col.name] === item.data[col.name]) && record[xColumn.name] == prevTime);
      if (prevData) {
        hasChainRatio = true;
        const prev = prevData[yCol.name];
        const ratio = (item.data[yCol.name] - prev) / prev;
        chainRatio = isNaN(ratio) ? '<td></td>' : `<td style="padding-left: 20px;color: ${ratio > 0 ? 'green' : ratio < 0 ? 'red' : null}">${formatNumber(ratio * 100)}%</td>`
      }
    }
    const className = chart.activeDims.length ? isActive ? 'active' : 'not-active' : '';
    const extra = typeof tooltipExtraDomStr === 'function' ? tooltipExtraDomStr(name, item.data[yCol.name], item.data) : '';
    return `<tr class="g2-tooltip-list-item ${className}">
            <td><span class="g2-tooltip-marker ${chart.type} ${item.mappingData?.shape}" style="background: ${item.color}"></span></td>
            <td class="g2-tooltip-name">${name}</td>
            <td class="g2-tooltip-value">${value}</td>
            ${chainRatio}
          </tr>
          ` + (extra ? `<tr class="g2-tooltip-list-item extra ${className}"><td colspan="3">${extra}</td></tr>` : '');
  }).join('');
  return `
      <div class="g2-tooltip-title">${title}</div>
      <table class="g2-tooltip-list">
        ${hasChainRatio ? '<tr><th></th><th>系列</th><th>值</th><th>环比</th></tr>' : ''}
        ${dataStr}
      </table>
      `;
}

export function pieToolTip(title: string, data: any[], chart) {
  let date;
  let dataStr;
  const timezone = chart.dataSource.timezone
  const isUTC8 = timezone === 'Asia/Shanghai'
  const timeOffset = momentTz.tz(timezone).format('Z')
  if (title) {
    const timeKey = 'time'; // todo 根据配置确定?;
    const valueKey = chart.strategy.yColumns[0].name;
    const item = data[0];
    const end = dateMoment(item.data[timeKey]);
    const start = dateMoment(end.valueOf() - chart.dataSource.timeWindow).format('YYYY/MM/DD HH:mm');
    date = isUTC8 ?  start + ' ~ ' + end.format('YYYY/MM/DD HH:mm') : momentTz.tz(end.valueOf() - chart.dataSource.timeWindow,timezone).format(`YYYY/MM/DD HH:mm`)  + ' ~ ' + momentTz.tz(end,timezone).format(`YYYY/MM/DD HH:mm 【 UTC${timeOffset} 】`);
    const value = item ? formatNumber(item.data[valueKey]) : '';
    dataStr = `<li class="g2-tooltip-list-item">
            <span class="g2-tooltip-marker ${chart.type} ${item?.mappingData?.shape}" style="background: ${item.color}"></span>
            <span class="g2-tooltip-name">${title}</span>
            <span class="g2-tooltip-value">${value} (${chart.getPercent(item.data)})</span>
          </li>`;
  }
  return `
      <div class="g2-tooltip-title">${date}</div>
      <ul class="g2-tooltip-list">
        ${dataStr}
      </ul>
      `;
}

export function geoMapToolTip(data: any[], chart) {
  let date;
  let dataStr;
  const timezone = chart.dataSource.timezone
  const isUTC8 = timezone === 'Asia/Shanghai'
  const timeOffset = momentTz.tz(timezone).format('Z')
  const timeKey = 'time'; // todo 根据配置确定?;
  const valueKey = chart.strategy.yColumns[0].name;
  const xKey = chart.strategy.xColumns[0].name;
  const item = data[0];
  if (item) {
    const end = dateMoment(item.data[timeKey]);
    const start = dateMoment(end.valueOf() - chart.dataSource.timeWindow).format('YYYY/MM/DD HH:mm');
    // date = start + ' ~ ' + end.format('YYYY/MM/DD HH:mm');
    date = isUTC8 ?  start + ' ~ ' + end.format('YYYY/MM/DD HH:mm') : momentTz.tz(end.valueOf() - chart.dataSource.timeWindow,timezone).format(`YYYY/MM/DD HH:mm`)  + ' ~ ' + momentTz.tz(end,timezone).format(`YYYY/MM/DD HH:mm 【 UTC${timeOffset} 】`);
    const value = item ? formatNumber(item.data[valueKey]) : '';
    dataStr = `<li class="g2-tooltip-list-item">
            <span class="g2-tooltip-marker ${chart.type} ${item?.mappingData?.shape}" style="background: ${item.color}"></span>
            <span class="g2-tooltip-name">${item.data[xKey] || item.data.name}</span>
            <span class="g2-tooltip-value">${value || 0}</span>
          </li>`;
  }

  return `
      <div class="g2-tooltip-title">${date}</div>
      <ul class="g2-tooltip-list">
        ${dataStr}
      </ul>
      `;
}

export function getCanvasElement(chart: Chart): HTMLCanvasElement {
  return chart.getCanvas().get('el');
}

export function toDataURL(chart: Chart) {
  const canvas = chart.getCanvas();
  const renderer = chart.renderer;
  const canvasDom = canvas.get('el');
  let dataURL = '';
  if (renderer === 'svg') {
    const clone = canvasDom.cloneNode(true);
    const svgDocType = document.implementation.createDocumentType(
      'svg',
      '-//W3C//DTD SVG 1.1//EN',
      'http://www.w3.org/Graphics/SVG/1.1/DTD/svg11.dtd'
    );
    const svgDoc = document.implementation.createDocument('http://www.w3.org/2000/svg', 'svg', svgDocType);
    svgDoc.replaceChild(clone, svgDoc.documentElement);
    const svgData = new XMLSerializer().serializeToString(svgDoc);
    dataURL = 'data:image/svg+xml;charset=utf8,' + encodeURIComponent(svgData);
  } else if (renderer === 'canvas') {
    dataURL = canvasDom.toDataURL('image/png');
  }
  return dataURL;
}

/**
 * 图表图片导出
 * @param chart chart 实例
 * @param name 图片名称，可选，默认名为 'G2Chart'
 */
export function downloadImage(chart: Chart, name: string = 'chart') {
  const link = document.createElement('a');
  const renderer = chart.renderer;
  const filename = `${name}${renderer === 'svg' ? '.svg' : '.png'}`;
  const canvas = chart.getCanvas();
  canvas.get('timeline').stopAllAnimations();
  setTimeout(() => {
    const dataURL = toDataURL(chart);
    if (window.Blob && window.URL && renderer !== 'svg') {
      const arr = dataURL.split(',');
      const mime = arr[0].match(/:(.*?);/)[1];
      const bstr = atob(arr[1]);
      let n = bstr.length;
      const u8arr = new Uint8Array(n);
      while (n--) {
        u8arr[n] = bstr.charCodeAt(n);
      }
      const blobObj = new Blob([u8arr], {type: mime});
      if (window.navigator.msSaveBlob) {
        window.navigator.msSaveBlob(blobObj, filename);
      } else {
        link.addEventListener('click', () => {
          link.download = filename;
          link.href = window.URL.createObjectURL(blobObj);
        });
      }
    } else {
      link.addEventListener('click', () => {
        link.download = filename;
        link.href = dataURL;
      });
    }
    const e = document.createEvent('MouseEvents');
    e.initEvent('click', false, false);
    link.dispatchEvent(e);
  }, 16);
}


export function dateStringFormatter(moment: Moment, timeWindow: number) {
  let prevDate = moment.clone().subtract(timeWindow);
  if (timeWindow < 0) {
    const t = moment;
    moment = prevDate;
    prevDate = t;
  }
  if (timeWindow >= 3600 * 1000 * 24) {
    const formatStr = moment.valueOf() === moment.clone().startOf('day').valueOf() ? 'YYYY-MM-DD' : 'YYYY-MM-DD HH:mm:ss';
    return prevDate.format(formatStr) + ' ~ ' +  moment.format(formatStr);
  } else {
    const timeStr = !!moment.second() ? 'HH:mm:ss' : 'HH:mm'
    return prevDate.format('YYYY-MM-DD') + ' ' + prevDate.format(timeStr)
      + ' ~ ' + moment.format((prevDate.isSame(moment, 'day') ? '' : 'YYYY-MM-DD ') + timeStr)
  }
}

export function measureTextWidth(str: string, fontSize: number = 14) {
  if (str === undefined || str === null || str === '') return 0
  const cvs = document.createElement('canvas');
  const ctx = cvs.getContext('2d');
  ctx.font = 'sans-serif ' + fontSize + 'px';
  return ctx.measureText(String(str ?? '')).width
}

function tempPathData(data: PathData) {
  const ds = new DataSet();
  const dv = ds.createView().source(
    JSON.parse(JSON.stringify(data)),
    {
    type: 'graph',
    edges: (d) => d.links,
  });
  dv.transform({
    type: 'custom-sankey'
  });
  return {nodes: dv.nodes, edges: dv.edges}
}

export function createPathData(data: PathData) {
  const temp = tempPathData(data);
  console.log(temp);
  return temp;
  const ds = new DataSet();
  const dv = ds.createView().source(data, {
    type: 'graph',
    edges: (d) => d.links,
  });
  dv.transform({
    type: 'diagram.sankey',
    nodeWidth: 0.008, // todo
    nodePadding: 0.03,
    sort: (a, b) => {
      if (a.value > b.value) {
        return 0;
      } else if (a.value < b.value) {
        return -1;
      }
      return 0;
    },
  });

  const edges = dv.edges.map((edge) => {
    return {
      source: edge.source.name,
      target: edge.target.name,
      name: edge.source.name === '首页 UV' ? edge.target.name : edge.source.name,
      x: edge.x,
      y: edge.y,
      value: edge.value,
    };
  });

  const nodes = dv.nodes.map((node) => {
    return {
      x: node.x,
      y: node.y,
      name: node.name,
    };
  });
  console.log({edges, nodes});
  return {edges, nodes}
}


export function sum<T>(values: T[], valueof?: (value: T, i: number, values: T[]) => number) {
  var n = values.length,
    i = -1,
    value,
    sum = 0;

  if (valueof == null) {
    while (++i < n) {
      if (value = +values[i]) sum += value; // Note: zero and null are equivalent.
    }
  }

  else {
    while (++i < n) {
      if (value = +valueof(values[i], i, values)) sum += value;
    }
  }

  return sum;
}

export function recordValueGetter(record: Record<string, any>, getKey: string) {
  if (typeof getKey !== 'string' || !record) {
    console.error('recordValueGetter Error')
    return null
  }
  const keys = getKey.split('.');
  return keys.reduce((res, k) => res ? res[k] : null, record)
}

export function getNormalPadding(v: number | number[]): number[] {
  if (typeof v === 'number' || !v) {
    return Array(4).fill(v || 0)
  } else if (v.length === 2) {
    return [v[0], v[1], v[0], v[1]]
  } else if (v.length === 3) {
    return [v[0], v[1], v[2], v[1]]
  } else {
    return [...v]
  }
}

export function isNumber(v: any) {
  return typeof v === 'number' && v - v === 0
}

export function copyFn(em){
  const oInput = document.createElement('textarea');
  oInput.value = em;
  document.body.appendChild(oInput);
  oInput.select(); // 选择对象
  document.execCommand("Copy"); // 执行浏览器复制命令
  oInput.className = 'oInput';
  oInput.style.display = 'none';
}
