import { Component, OnInit } from '@angular/core';
import {ActivatedRoute} from "@angular/router";
import {CrowdService} from "../../../../core/services/crowd.service";
import {
  ExaminationOrderDetail,
  ExaminationOrderStatus,
  ExaminationOrderStatusName, ExaminationOrderStep
} from "../../../../interface/crowd";
import {FormModalService} from "../../../../shared/form-modal/form-modal.service";
import {CommonService} from "../../../../core/services/common.service";
import {NzMessageService} from "ng-zorro-antd";

@Component({
  selector: 'app-exam-order-detail',
  templateUrl: './exam-order-detail.component.html',
  styleUrls: ['./exam-order-detail.component.less']
})
export class ExamOrderDetailComponent implements OnInit {

  detail: ExaminationOrderDetail;
  statusNames = ExaminationOrderStatusName;
  loading = true;
  reply = '';
  constructor(
    private activatedRoute: ActivatedRoute,
    private crowdService: CrowdService,
    private formModalService: FormModalService,
    private commonService: CommonService,
    private nzMessageService: NzMessageService
  ) { }

  ngOnInit(): void {
    this.activatedRoute.params.subscribe(v => {
      this.getDetail(v.id)
    })
  }

  get allow() {
    return this.detail?.current_operator?.split(',').includes(this.commonService.ldapName)
      && this.detail.status === ExaminationOrderStatus.Processing
  }

  getDetail(id) {
    this.crowdService.getExaminationDetail(id).subscribe(v => {
      this.detail = v;
      this.loading = false;
    })
  }

  showCrowd() {
    this.formModalService.showCrowdModal({id: this.detail.crowd_id}).subscribe()
  }

  action(agree: boolean) {
    this.crowdService.approvalOrder({agree, reply: this.reply, crowd_id: this.detail.crowd_id, id: this.detail.id})
      .subscribe(v => {
        this.getDetail(this.detail.id);
        this.nzMessageService.success('操作成功');
      })
  }

  getCandidatesNames(step: ExaminationOrderStep): string {
    if (step.operation === '审批中' || step.operation === '未审批') {
      return step.candidates.map(i => i.name).join('， ')
    } else {
      return step.operator;
    }
  }

  getRole(step: ExaminationOrderStep): string {
    return step.candidates?.[0]?.role || '用户';
  }

  getColor(step: ExaminationOrderStep): string {
    switch (step.operation) {
      case '提交审批':
        return 'green'
      case '审批中':
        return 'blue'
      case '未审批':
        return 'gray'
      case '审批通过':
        return 'green'
      case '审批驳回':
        return 'red'
      default:
        return 'gray'
    }
  }
}
