import { Component, OnInit,ViewChild } from '@angular/core';
import {NzUploadFile} from "ng-zorro-antd/upload";
import {NzMessageService, NzModalService, NzNotificationService, NzUploadComponent} from "ng-zorro-antd";
import {TrackServerReqService} from 'src/app/core/services/track-server-req.service';
import {ExploreChartComponent} from "../../../shared/explore-chart/explore-chart.component";
import {downloadExample} from "src/app/shared/utils/xlsx";

@Component({
  selector: 'app-batch-option',
  templateUrl: './batch-option.component.html',
  styleUrls: ['./batch-option.component.less']
})
export class BatchOptionComponent implements OnInit {
  @ViewChild(ExploreChartComponent, {static: false}) chartComponent: ExploreChartComponent;

  constructor(
    private messageService: NzMessageService,
    private nzNotificationService: NzNotificationService,
    private tsr: TrackServerReqService,

  ) {
   }

  ngOnInit(): void {
  }
  currentFile: NzUploadFile = null;
  fileName = '';

  downLoadExcel() {
    downloadExample({
      data: {
        '事件': [["名称","描述","标识符","平台","类型","业务"]],
        '变量': [["名称","描述","标识符","类型"]],
        '关系': [["事件标识符","事件级变量标识符"]],
      },
      fileName: '批量导入埋点事件模板',
      fileType: 'xlsx'
    });
  }

  beforeUpload = (file: NzUploadFile) => {
    console.log(file, 11)
    if (!(file.type.includes('sheet'))) {
      this.messageService.error('格式错误，只能选择xlsx文件')
      return false
    }
    this.currentFile = file;
    // this.currentFile = this.ArrayBufferToBase64(file);
    this.fileName = file.name;

    return false
  }
  // 上传文件
  create() {
    this.tsr.uploadFile(this.currentFile).subscribe(
      res => {
        this.messageService.success('创建成功')
        this.cancelFn()
      },
      error => {
        this.nzNotificationService.error('失败', error)
      }
    )
  }
  cancelFn() {
    this.currentFile = null;
    this.fileName = '';
  }

}
