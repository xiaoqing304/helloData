import {Component, OnInit, AfterViewInit} from '@angular/core';
import {CohortService} from 'src/app/core/services/cohort.service';
import {CommonService} from 'src/app/core/services/common.service';

import {DatePipe} from '@angular/common';
import {ClipboardService} from 'ngx-clipboard';
import {ActivatedRoute, Router} from '@angular/router';

import {NzMessageService, NzTabComponent} from 'ng-zorro-antd';
import {FormGroup, FormBuilder, FormControl, Validators, ValidationErrors, FormArray} from '@angular/forms';
import {Observable, Observer} from 'rxjs';
import {
  getMeasureFuncDict,
  getFilterOperatorDict,
  getFieldTypeOperatorDict,
  getUrlPrefix,
  getDimensionType,
} from 'src/app/shared/utils/dictionary';
import {getUuid} from 'src/app/shared/utils/generator';
import {isBlank} from 'src/app/shared/utils/unit';
import {createDateInstance} from "../../../shared/utils/date";
import {addFilterForm, checkAllForm} from "../../../shared/utils/form";
import {TtI18nBase} from "../../../shared/i18n/tt-i18n.base";
import {I18nService} from "../../../core/services/i18n.service";
import * as moment from "moment";
import {FilterMode, TableField} from "../../../interface/base";
import {FormModalService} from "../../../shared/form-modal/form-modal.service";


export type HandleOkType = 'create' | 'edit' | 'copy' | 'share';

@Component({
  selector: 'app-cohort',
  templateUrl: './cohort.component.html',
  styleUrls: ['./cohort.component.css']
})
export class CohortComponent extends TtI18nBase implements OnInit, AfterViewInit {
  constructor(
    private fb: FormBuilder,
    private cohortService: CohortService,
    private formModalService: FormModalService,
    private clipboardService: ClipboardService,
    private commonService: CommonService,
    private activatedRoute: ActivatedRoute,
    private router: Router,
    private msg: NzMessageService,
    protected i18nService: I18nService
  ) {
    super(i18nService)
  }

  FilterMode = FilterMode
  cohortOwnerTabs = ['My Cohorts', 'All Cohorts'];
  currentSelectedCohortOwnerIndex = 0;
  currentSelectedCohortTypeIndex = 0;
  cohortList: any = [];
  cohortShowList: any = [];
  cohortData: any = [];
  cohortResultList = [];
  cohortNameList = [];
  timeInterval = 0;
  measureStartTime: any;
  measureEndTime: any;
  measureTimeRange = null;
  shareUrl = null;
  activeControl = false;
  notEventControl = true;
  /** 控制 share 操作时 创建页面是否展开 */
  isShareModalVisible = false;
  datePipe = new DatePipe('en-US');

  inputValue: any = null;
  handleOkType: HandleOkType;

  tableIdDict = {};

  timeWindow: any = [];

  allowEdit = true;

  get username() {
    return this.commonService.username;
  }

  /** common */
  onSelectedCohortOwnerChange(event: { index: number; tab: NzTabComponent }) {
  }

  /**
   * 初始化函数
   */
  ngOnInit() {
    this.initData();
  }

  ngAfterViewInit(): void {
    this.initShare();
  }

  isSuperman() {
    return this.commonService.isSuperman();
  }

  initData() {
    this.commonService.getDatasetCache().subscribe(v => {
      v.map(x => {
        this.tableIdDict[x['id']] = x['alias'];
      });
    })
    this.cohortService.listCohorts({fetch_all: 1, table_id: 1}).subscribe(v => {
      this.cohortList = v.sort((a, b) => b.update_time - a.update_time);
      this.cohortData[1] = this.cohortList;
      this.cohortShowList[1] = this.cohortData[1];
    });
    this.cohortService.listCohorts({fetch_all: 0, table_id: 1}).subscribe(v => {
      this.cohortList = v.sort((a, b) => b.update_time - a.update_time);
      this.cohortData[0] = this.cohortList;
      this.cohortShowList[0] = this.cohortData[0];
    });
  }

  initShare() {
    const params = this.activatedRoute.snapshot.queryParams;
    if (params.hasOwnProperty('cohort_id')) {
      this.edit(params['cohort_id']);
    }
  }

  /**
   * 根据输入的 value 查着 key
   * 输入 obj
   * 和需要查询的 value
   */
  findKey(obj, value, compare = (a, b) => a === b) {
    return Object.keys(obj).find(k => compare(obj[k], value));
  }

  /**
   * 弹窗内功能控制开关
   */
  handleCancel(): void {
    if (this.handleOkType === 'share') {
      this.isShareModalVisible = false;
    } else {
      this.activeControl = false;
      this.notEventControl = true;
    }
  }

  copyToClipboard() {
    this.clipboardService.copyFromContent(
      this.shareUrl
    );
  }

  addCohort(event: MouseEvent) {
    this.formModalService.showCohortModal().subscribe(v => {
      if (v.status === 'SUCCESS') {
        this.initData();
      }
    });
  }

  search(event: MouseEvent): void {
    if (!isBlank(this.inputValue.trim())) {
      this.cohortShowList[1] = this.cohortData[1].filter(
        d => d.name.toLowerCase().indexOf(this.inputValue.toLowerCase()) !== -1
      );
      this.cohortShowList[0] = this.cohortData[0].filter(
        d => d.name.toLowerCase().indexOf(this.inputValue.toLowerCase()) !== -1
      );
    } else {
      this.cohortShowList[0] = this.cohortData[0];
      this.cohortShowList[1] = this.cohortData[1];
    }
  }

  edit(id: string) {
    this.formModalService.showCohortModal({id}).subscribe(v => {
      if (v.status === 'SUCCESS') {
        this.initData();
      }
    })
  }

  copy(id: string) {
    this.formModalService.showCohortModal({id}, true).subscribe(v => {
      if (v.status === 'SUCCESS') {
        this.initData();
      }
    })
    return;
  }

  /**
   * 点击explore，需要跳转到explore界面
   * 在explore界面，filter条件为对应的cohort 【 shard.user_id is in cohort, cohort: cohort 1 】
   * base advanced compare 都要填充对应的条件
   *
   * 和explore的联动
   *  1.通过URL的方式，进行页面跳转，
   *  2.然后把对应cohort的条件，填充到对应的方框里 [ is in cohort or is not in cohort ]
   *  问题 1: 如何把相关的条件数据填充到对应的列表
   *  问题 2: cohort生成之后，thor后端数据库，是否要保留这些user id，以方便用户在explore进行查询
   *  问题 3: 参数传递
   *  这个function暂时没起到作用，等待重构进行优化
   */
  explore(cohortId: string, tableName: string) {
    this.router.navigate(['/analysis/explore'], {
      queryParams: {
        cohort_id: cohortId,
        table_name: tableName,
        table_id: this.findKey(this.tableIdDict, tableName),
        type: 'cohort'
      }
    });
  }

  share(id: string) {
    this.shareUrl = `${getUrlPrefix()}/cohort/?cohort_id=${id}`;
    this.isShareModalVisible = true;
    this.handleOkType = 'share';
  }

  delete(id: string, i: number) {
    this.cohortService.deleteCohort({cohort_id: id}).subscribe(
      v => {
        this.cohortShowList[i] = this.cohortShowList[i].filter(x => x.id !== id);
        this.initData();
        this.commonService.clearDimensionCache()
      }
    );
  }

}
