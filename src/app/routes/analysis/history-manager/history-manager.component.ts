import {Component, OnInit, TemplateRef, ViewChild} from '@angular/core';
import {ColumnCfg} from "../../../shared/common-table/common-table.component";
import * as moment from "moment";
import {d1, d8, getDurationStr} from "../../../shared/utils/date";
import {HttpClient} from "@angular/common/http";
import {CommonService} from "../../../core/services/common.service";
import {dateMoment} from "../../../shared/tt-chart/chart/utils";
import {ExploreService} from "../../../core/services/explore.service";
import {NzMessageService, NzModalService} from "ng-zorro-antd";
import {editor, languages} from 'monaco-editor';
import {NzCodeEditorComponent} from "ng-zorro-antd/code-editor";
import {map} from "rxjs/operators";

interface HistoryRecord {
  errorMessage: string;
  preQuery: number;
  queryDuration: number;
  queryId: string;
  querySource: string;
  queryType: string;
  sample: boolean;
  shortDetail: string[];
  shortUrl: string;
  startTime: number;
  statementId: number[];
  status: string;
  tableId: number
  originalStatementId: number
  totalTime: number;
  username: string;
}

const queryTypes = ['事件分析', '明细查询', '路径分析', '分布分析', '留存趋势', '留存表', '漏斗分析', '探活任务', '人群分析', '实验分析', '指标监控', '看板查询', '看板调度任务', '人群人数计算', '画像人群人数计算']

@Component({
  selector: 'app-history-manager',
  templateUrl: './history-manager.component.html',
  styleUrls: ['./history-manager.component.less']
})
export class HistoryManagerComponent implements OnInit {

  tableCol: ColumnCfg[] = [
    {key: 'startTime', width: '12%', sort: 'date', format: (value) => moment(value).format('YYYY-MM-DD HH:mm:ss')},
    {key: 'queryType', width: '8%', filter: queryTypes.map(i => ({value: i, text: i}))},
    {key: 'username', width: '8%', ellipsis: true},
    {
      key: 'tableId', width: '5%', filter: this.commonService.getDatasetCache()
        .pipe(map(v => v.map(i => ({value: i.id, text: `${i.alias}[ID:${i.id}]`}))))
    },
    {
      key: 'status', width: '8%',
      filter: [
        {value: '运行', text: '运行中'},
        {value: '排队,等待', text: '排队中'},
        {value: '成功', text: '查询成功'},
        {value: '失败', text: '查询失败'},
        {value: '取消', text: '查询取消'}
        ],
      filterFn: (value: string[], data: HistoryRecord) =>
        value.reduce((res, item) => [...res, ...item.split(',')], [])
          .some(i => data.status.includes(i)),
    },
    {key: 'totalTime', width: '8%', sort: 'number', format: value => value > 0 ? getDurationStr(value) : '-'},
    {key: 'queryDuration', width: '8%', sort: 'number', format: value => value > 0 ? getDurationStr(value) : '-'},
    {key: 'preQuery', width: '8%', sort: 'number', format: value => value > 0 ? getDurationStr(value) : '-'},
    // {key: 'sample', width: '14%'},
    {
      key: 'shortDetail', ellipsis: true, filter: 'fuzzy', filterWidth: '220px',
      format: (v) => v.join('\n'),
      filterFn: (value, data: HistoryRecord) =>
        String(`${data.queryId}&*${data.statementId.toString()}&*${data.username}&*${data.shortUrl}&*${data.shortDetail.length > 1 ? '[分拆]' : ''}&*${data.shortDetail}`)
          .toLowerCase().includes(value?.trim().toLowerCase())
    },
    // {key: 'statementId', width: '100px', format: value => value?.toString()},
    {key: 'action', width: '150px'}
  ]
  allList: HistoryRecord[] = [];
  curRecord: HistoryRecord;
  modalVisible = false;
  loading = true;
  notManager = false;
  splitQuery = false;
  dateRange = [
    dateMoment().subtract(1, 'd').startOf('d').toDate(),
    dateMoment().endOf('d').toDate(),
  ];
  detailLoading = false;
  detail: { start: number, end: number, code: string, result: string };
  resultFull = false;
  codeFull = false;

  @ViewChild('statementDetailRef', {static: false}) detailRef: TemplateRef<any>;

  constructor(
    private commonService: CommonService,
    private exploreService: ExploreService,
    private nzMessageService: NzMessageService,
    private nzModalService: NzModalService,
    private http: HttpClient
  ) {
  }

  ngOnInit(): void {
    this.fetchHistoryList();
  }

  get isSuperman() {
    return this.commonService.isSuperman();
  }

  get username() {
    return this.commonService.username;
  }

  fetchHistoryList() {
    const [start, end] = this.dateRange;

    this.http.post<HistoryRecord[]>('/query_log/list',
      {
        fetch_all: !this.username || this.isSuperman ? 1 : 0,
        begin_date: dateMoment(start).format('YYYY-MM-DD HH:mm:ss'),
        end_date: dateMoment(end).format('YYYY-MM-DD HH:mm:ss'),
      }).pipe(
        map(v => v.map(item => {
          if (item.status === '查询成功' && item.queryDuration === 0) {
            item.queryDuration = item.preQuery;
            item.preQuery = 0;
          }
          return item
        }))
      ).subscribe(v => {
        if (this.isSuperman) {
          this.allList = v.filter(i =>
            (!this.splitQuery || i.statementId.length > 1) &&
            (!this.notManager || !i.username.toLowerCase().startsWith('thor') && !this.commonService.isSuperman(i.username))
          );
        } else {
          this.allList = v.filter(i => i.username === this.username)
        }
      })
  }

  getStatusColor(status: string) {
    switch (status) {
      case '查询成功':
        return 'success';
      case '查询失败':
        return 'error';
      case '查询取消':
        return 'default';
      default:
        return 'warning'
    }
  }

  showStatementDetail(id: number) {
    this.fetchDetail(id);
    this.nzModalService.create({
      nzTitle: 'Statement详情',
      nzContent: this.detailRef,
      nzWidth: 1000,
      nzFooter: []
    })
  }

  fetchDetail(id: number) {
    this.detailLoading = true;
    this.http.get<any>('/query_log/statement_detail?statement_id=' + id).subscribe(v => {
      this.detailLoading = false;
      this.detail = v;
      this.detail.result = JSON.stringify(JSON.parse(v.result), null, '\t');
    }, error => {
      this.detail = null
      this.detailLoading = false;
    })
  }

  showDetail(item: HistoryRecord) {
    this.curRecord = item;
    this.modalVisible = true;
  }

  durationStr(val: number) {
    return val > 0 ? getDurationStr(val) : '-';
  }

  abort(data: HistoryRecord) {
    this.exploreService.cancelQueryChart({query_client_qid: data.queryId, statement_id: data.originalStatementId})
      .subscribe(v => {
        this.nzMessageService.success('操作成功');
        this.fetchHistoryList();
      })
  }

  editorInit(ev: editor.ICodeEditor | editor.IEditor) {
    console.log('INIT', ev)
  }

  updateEditorLayout(editorComp: NzCodeEditorComponent) {
    setTimeout(() => {
      editorComp.layout();
    })
  }
}














