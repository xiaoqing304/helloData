import {Column, DataSource} from "../tt-chart/chart";
import {createPathData, dateMoment} from "../tt-chart/chart/utils";
import axios from 'axios';
const loadXlsx = () => import('xlsx');
import momentTz from 'moment-timezone';

export const createAoaData = (links: {source: string, target: string, value: number}[]) => {
  const resultObj: {[s: string]: {s: number, t: number}} = {}
  links.forEach(v => {
    resultObj[v.source] = resultObj[v.source] || {s: 0, t: 0}
    resultObj[v.target] = resultObj[v.target] || {s: 0, t: 0}
    resultObj[v.source].s += v.value
    resultObj[v.target].t += v.value
  })
  return Object.keys(resultObj)
    .sort((a, b) => parseInt(a) - parseInt(b))
    .map(k => [k, resultObj[k].s || resultObj[k].t])
}

export const exportFile = async (links: {source: string, target: string, value: number}[], name, fileType: 'xlsx' | 'csv' | 'xls' = 'xlsx') => {
  const XLSX = await loadXlsx()
  const header = ['Node', 'Value']
  const aoaData = createAoaData(links);
  aoaData.unshift(header)
  const wb = XLSX.utils.book_new()
  const ws = XLSX.utils.aoa_to_sheet(aoaData)
  XLSX.utils.book_append_sheet(wb, ws, 'Sheet1')
  XLSX.writeFile(wb, `${name}.${fileType}`)
}

export function downloadBase64(base64: string, name: string, type = 'jpeg') {
  let aLink = document.createElement('a');
  let blob = base64ToBlob(base64);

  let evt = document.createEvent("HTMLEvents");
  evt.initEvent("click", true, true);
  aLink.download = name + '.' + type;
  aLink.href = URL.createObjectURL(blob);
  aLink.dispatchEvent(new MouseEvent('click', {bubbles: true, cancelable: true, view: window}));
}

function base64ToBlob(code) {
  let parts = code.split(';base64,');
  let contentType = parts[0].split(':')[1];
  let raw = window.atob(parts[1]);
  let rawLength = raw.length;

  let uInt8Array = new Uint8Array(rawLength);

  for (let i = 0; i < rawLength; ++i) {
    uInt8Array[i] = raw.charCodeAt(i);
  }
  return new Blob([uInt8Array], {type: contentType});
}

export async function downloadDataSource(name: string, fileType: 'xls' | 'xlsx' | 'csv', dataSource: DataSource, xAxisTimeBase, useOrigin?: boolean) {
  const {utils, writeFile} = await loadXlsx();
  if (dataSource.links) {
    downloadPath(name, fileType, dataSource);
    return;
  }
  const columns: Column[] = getNotOneValueColumns(dataSource);
  const data = dataSource.data.map(i => {
    const item: Record<string, any> = {}
    columns.forEach(col => {
      if (col.dataType === 'Date') {
        item[columnName(col)] = momentTz.tz(parseInt(i[col.name]),dataSource.timezone).subtract(xAxisTimeBase === 'start' ? dataSource.resolution : 0).format('YYYY/MM/DD HH:mm:ss.SSS')
      } else {
        // item[columnName(col)] = col.labelFormat?.(i[col.name], useOrigin ? 'origin' : 'file', i) || i[col.name]
        item[columnName(col)] = i[col.name]
      }
    })
    return item
  })
  const ws = utils.json_to_sheet(data,
    {
      header: columns.map(i => columnName(i))
    });

  const wb = utils.book_new()
  utils.book_append_sheet(wb, ws, 'Sheet1')
  writeFile(wb, `${name}.${fileType}`)
}

export async function downloadPath(name: string, fileType: 'xls' | 'xlsx' | 'csv', dataSource: DataSource) {
  const {utils, writeFile} = await loadXlsx();
// @ts-ignore
  const {nodes, edges} = createPathData({nodes: dataSource.data, links: dataSource.links})
  const nodeWs = utils.json_to_sheet(nodes.map(i => ({name: i.name, value: i.value, depth: i.depth})));
  const linkWs = utils.json_to_sheet(edges.map(i => ({source: i.source, target: i.target, value: i.value,})));
  const wb = utils.book_new()
  utils.book_append_sheet(wb, nodeWs, '节点');
  utils.book_append_sheet(wb, linkWs, '路径');
  writeFile(wb, `${name}.${fileType}`)
}

function columnName(col) {
  return ((col.alias || '') + (col.state?.desc || '')) || col.name
}

export function onlyOneValue(key: string, dataSource: DataSource) {
  return dataSource?.columnValues[key]?.length === 1
}

export function getNotOneValueColumns(dataSource: DataSource) {
  return dataSource.columns
    .filter(i => !(['group', 'measure', 'timeCompare'].includes(i.name) && onlyOneValue(i.name, dataSource)))
}

export async function downloadExample({data, fileName, fileType}) {
  const XLSX = await loadXlsx()
  const wb = XLSX.utils.book_new()

  Object.keys(data).forEach(key => {
    XLSX.utils.book_append_sheet(wb, XLSX.utils.aoa_to_sheet(data[key]), key)
  })

  XLSX.writeFile(wb, `${fileName}.${fileType}`)
}

export function downloadToExcel(filename:string,eventId:number[],projectId){
  axios({
    url:'/javapoints/m/point/background/excel/download',
    method:'post',
    data:{
      projectId,
      eventId,
    },
    headers:{
      'point-aegis-token': localStorage.getItem('token')
    },
    responseType:'blob'
  }).then(data=>{
    let blob = new Blob([data.data], {type: 'application/octet-stream'});
    var blobURL = window.URL.createObjectURL(blob);
    var tempLink = document.createElement('a'); 
    tempLink.style.display = 'none';
    tempLink.href = blobURL;
    tempLink.setAttribute('download', `${filename}.xlsx`);
    if (typeof tempLink.download === 'undefined') {
      tempLink.setAttribute('target', '_blank');
    }
    document.body.appendChild(tempLink);
    tempLink.click();
    document.body.removeChild(tempLink);
    window.URL.revokeObjectURL(blobURL);
  })
}
