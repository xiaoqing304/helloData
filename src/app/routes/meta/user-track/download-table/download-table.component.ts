import { Component, OnInit, Input } from '@angular/core';
import {downloadExample} from "src/app/shared/utils/xlsx";

@Component({
  selector: 'app-download-table',
  templateUrl: './download-table.component.html',
  styleUrls: ['./download-table.component.less']
})
export class DownloadTableComponent implements OnInit {

  constructor() { }

  @Input() columns:any;
  @Input() list:any;
  @Input() title:string;
  ngOnInit(): void {
  }

  downLoadExcel() {
    const downColumn = [];
    const downColumnName = [];
    const downData = [];
    this.columns.forEach(item => {
      if(item.key !== 'action') {
        downColumn.push(item.key)
        downColumnName.push(item.name)
      }
    })
    this.list.forEach((item, index) => {
      downData[index] = downData[index] || []
      downColumn.forEach(key => {
        downData[index].push(item[key]) 
      })
    })
    downData.unshift(downColumnName)
    downloadExample({
      data: {
        [this.title]: downData,
      }, 
      fileName: this.title, 
      fileType: 'xlsx'
    });
  }

}
