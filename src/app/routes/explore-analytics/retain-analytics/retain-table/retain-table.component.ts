import {Component, EventEmitter, Input, OnChanges, OnInit, Output, SimpleChanges} from '@angular/core';
import {DataSource} from "../../../../shared/tt-chart/chart";
import {RetainAnalyticsService} from "../retain-analytics.service";
import {formatNumber} from "../../../../shared/utils/unit";
import {calculateColor} from "../../../../shared/utils/color";
import {ChartFilter, ChartState, ViewStyle} from "../../../../interface/base";
import {ExploreService} from "../../../../core/services/explore.service";
import {ChartResponseStatus} from "../../../../interface/response";
import {dateMoment} from "../../../../shared/tt-chart/chart/utils";
import moment from 'moment';
import { ignoreElements } from 'rxjs/operators';

@Component({
  selector: 'app-retain-table',
  templateUrl: './retain-table.component.html',
  styleUrls: ['./retain-table.component.less']
})
export class RetainTableComponent implements OnInit {
  
  private tableSource: DataSource;
  @Input() formData: any;
  @Input() dataSource: DataSource;
  @Input() view = '';
  @Output() stateChange = new EventEmitter()
  @Input() checked = [];
  currentValue:any = [];
  loading = false;
  columns = [];
  tableData: Record<string, any>[] = [];
  constructor(
    private exploreService: ExploreService,
    private RetainAnalyticsService: RetainAnalyticsService,
  ) { }

  get form () {
    return this.RetainAnalyticsService.form;
  }

  formatNumber = formatNumber;
  percent = (v) => isNaN(v) ? '-' : formatNumber(v * 100) + '%'

  ngOnInit(): void {
  }

  ngOnChanges(changes: SimpleChanges) {
    console.log(changes, 45)
    if (changes.hasOwnProperty('dataSource')) {
      this.transformData();
    }
    if (changes.hasOwnProperty('checked')) {
      // changes.checked.
      this.currentValue = changes.checked
      console.log(changes.checked, 52)
    }
  }

  disChecked(record: Record<string, any>) {
    return this.form.get('state')?.value?.filter?.some((i: ChartFilter) => i.field === 'group' && i.values.length === 1 && i.values[0] === record.group);
  }
  hasChecked(record: Record<string, any>) {
    if(this.checked.includes(record.name)) {
      return true
    } 
    return false
    console.log(this.checked, record.name, 56)
    // return this.checked.includes(record.name)
  }
  onItemChecked(record: Record<string, any>, checked: boolean) {
    // const state: ChartState = {...this.form.get('state')?.value};
    // state.filter = state.filter.map(i => {
    //   if (i?.field !== 'group') {
    //     return i
    //   }
    //   i.values = i.values || [];
    //   if (checked) {
    //     return {field: 'group', values: Array.from(new Set([...(i.values.length < 2 ? i.values : i.values.slice(1)), record.group]))}
    //   } else if (i.values.length > 1) {
    //     return {field: 'group', values: i.values.filter(ii => ii !== record.group)}
    //   } else {
    //     return i;
    //   }
    // });
    // this.form.get('state').setValue(state);
    // this.stateChange.emit(state)
    if(checked) {
      this.currentValue.currentValue.push(record.name)
    } else {
      const index = this.currentValue.currentValue.indexOf(record.name)
      this.currentValue.currentValue.splice(index, 1)
    }
    console.log(this.currentValue, 9111111)
    this.stateChange.emit(this.currentValue.currentValue)
  }
  setMatriTable(targetData) {
    console.log(targetData, 76)
    const { columnValues,columns,data } = targetData;
    let newData = [];
    let tableColumns: any[] = [{
      title: '',
      key: 'name',
      showTime: '',
    },{
      title: '初始人数',
      key: 'start',
      showTime: '',
    }];
    columnValues.showX.forEach((item, index) => {
      tableColumns.push({
        title: item,
        key: columnValues.showXKey[index],
      })
    })
    columnValues.measure.forEach((x, timeIndex) => {
      const temp : any = {};
      temp.name = x;
      temp['start'] = columnValues['初始人数'][timeIndex];
      columnValues.showXKey.forEach((key, index) => {
        const max = Math.max(...columnValues[key])
       
        temp['end'+index] = columnValues[key][timeIndex] || 0;
        temp['showValue'+index] =temp['end'+index] && temp['start'] ? ((temp['end'+index]/temp['start']) * 100).toFixed(2) + '%' : 0;
        temp['background'+index] = {
          "background": temp['end'+index] && max ? calculateColor('#1b74da', '#00f', temp['end'+index] / max) : ''
        }
      })
      newData.push(temp)
      
     
    })
    console.log(newData, 107)

     this.columns = tableColumns;
   this.tableData = newData;



   
    
  //   columns.forEach((item, i) => {
  //     if(item.name !== '初始人数' && item.name !== 'time') {
  //       tableColumns.push({
  //         title:  item.name == 0 ? '当日' :  item.name ==  1 ? '次日' :`${item.name}日后`,
  //         key:  item.name + '', 
  //         showTime: dateMoment(item.time).format('YYYY/MM/DD'),
  //       })
  //     }
  //   })
  //  data.forEach((item, index) => {
  //    item.start = item['初始人数']
  //    item.name = dateMoment(item.time).format('YYYY/MM/DD')
  //   //  item.showName =  dateMoment(item.time).format('YYYY/MM/DD')
  //  })
  //  this.columns = tableColumns;
  //  this.tableData = data;
  //  console.log(this.columns, this.tableData, 96)
  }

  createTableData() {
    
    const {data, columnValues, columns} = this.dataSource
    const list = [];
    let tableColumns: any[] = [{
      title: '',
      key: 'name',
      showTime: '',
    }];
    const { retentionTitle, } =   columnValues;
      console.log(this.dataSource, 76)
    if (columnValues.group && columnValues.group.length > 0) {
      tableColumns.push({key: 'group', title: this.form.get('compareType').value === 'crowd' ? '人群' : this.form.get('dimension.0').value.field.alias});
      columnValues.group.forEach(i => {
        const obj = {
          name: 'user'
        };
        columnValues.time.forEach((startItem, index)=> {
          obj['start'+index] = columnValues.start[index];
          obj['end'+index] = columnValues.end[index];
          obj['value'+index] =columnValues.value[index];
          obj['showValue'+index] = (columnValues.value[index] * 100).toFixed(2) + '%'
        })
        list.push(obj)
      })
    } else {
      if(this.view === 'retention_matrix') {
        this.setMatriTable(this.dataSource)
        return 
      }
       const max = Math.max(...columnValues.end)
  
        const obj = {
          name: 'user'
        };
        columnValues.retentionTitle.forEach(item => {
          obj.name = item;
          columnValues.time.forEach((time, index)=> {
            obj['start'+index] =columnValues.start[index];
            obj['end'+index] = columnValues.end[index];
            obj['value'+index] =columnValues.value[index];
            obj['background'+index] = {
              "background": columnValues.end[index] ? calculateColor('#1b74da', '#00f', columnValues.end[index] / max) : ''
            }
            obj['showValue'+index] = (columnValues.value[index] * 100).toFixed(2) + '%'
          })
          list.push(obj)
        })
        
    }
    // const stepColumn = columns.find(i => i.name === 'dim_stable');
    columnValues.time.forEach((_, i) => {
      let obj = {
        key: i + '', 
        title: i === 0 ? '当日' :   i === 1 ? '次日' :`${i}日后`,
        showTime:  dateMoment(_ -  86400000 ).format('YYYY/MM/DD')
      }
      if(this.view === 'retention_tendency') {
        obj.title = dateMoment(_ -  86400000 ) .format('YYYY/MM/DD');
      }
      tableColumns.push(obj);
    })
    // columnValues.end.forEach((item, index) => {
    //   let temp = {
    //     name: 'user',
    //     start
    //   };
    //   temp['r' + (index + 1)] = columnValues.value[index]
    //   temp[(index + 1)] = columnValues.end[index]
    //   list.push(temp)
    // })
   


    // list.forEach(item => {
    //   columnValues.dim_stable.forEach((_, i) => {
    //     if (i < columnValues.dim_stable.length - 1) {
    //       item['r' + (i + 1)] = item[i + 2] / item[i + 1];
    //     } else {
    //       item.r0 = item[_] / item[1]
    //     }
    //   })
    // })

    this.columns = tableColumns;
    this.tableData = list;
    console.log(this.columns, this.tableData,  135)
  }

  transformData() {
    if (!this.dataSource) {
      return;
    }
    if(this.dataSource.columnValues.group) {
      this.dataSource.columnValues.group = this.dataSource.columnValues.group.filter(x => x)
      if(this.dataSource.columnValues.group.length === 0) {
        delete this.dataSource.columnValues.group
      }
    }
   
    console.log(this.dataSource, 116)
    if (this.dataSource.columnValues.time?.length > 1) {
      // this.loading = true;
      // this.exploreService.exploreChart({...this.formData, view: this.view, drill_state: {...this.formData.drill_state, time_window: 'off'}})
      //   .subscribe(v => {
      //     if (v.status === ChartResponseStatus.SUCCESS) {
      //       this.tableSource = {...this.dataSource, data: v.dataSource.data || []}
      //       this.createTableData();
      //       this.loading = false;
      //     } else if (v.status === ChartResponseStatus.ERR) {
      //       this.loading = false;
      //     }
      //   })
      this.createTableData();
    } else {
      this.tableSource = this.dataSource;
      this.createTableData();
    }
  }


}
