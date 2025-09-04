import { Component, HostBinding, OnInit } from '@angular/core';
import {ExaminationOrder, ExaminationOrderStatus, ExaminationOrderStatusName} from "../../../interface/crowd";
import * as moment from "moment";
import {CrowdService} from "../../../core/services/crowd.service";
import {Router} from "@angular/router";
import { DeviceService } from 'src/app/core/services/device.service';
@Component({
  selector: 'app-exam-order-list',
  templateUrl: './exam-order-list.component.html',
  styleUrls: ['./exam-order-list.component.less']
})
export class ExamOrderListComponent implements OnInit {

  statusList = Object.keys(ExaminationOrderStatus).map(k => ({value: ExaminationOrderStatus[k], text: ExaminationOrderStatusName[ExaminationOrderStatus[k]]}))
  dataList$ = this.crowdS.getExaminationList();
  sortKey: string
  sortValue: string;
  @HostBinding('class.is_mobile') get isMobile () {
    return this.deviceService.isMobile;
  }
  listOfColumns = [
    {
      name: 'Name',
      key: 'name',
      sortOrder: null,
      sortFn: (a: ExaminationOrder, b: ExaminationOrder) => a.name.localeCompare(b.name),
      sortDirections: ['ascend', 'descend', null],
    },
    {
      name: 'Creator',
      key: 'creator',
      sortDirections: ['ascend', 'descend', null],
      sortOrder: null,
      sortFn: (a: ExaminationOrder, b: ExaminationOrder) => a.creator.localeCompare(b.creator)
    },
    {
      name: 'Create Time',
      key: 'create_time',
      sortDirections: ['ascend', 'descend', null],
      sortOrder: null,
      sortFn: (a: ExaminationOrder, b: ExaminationOrder) => a.create_time - b.create_time,
      format: (v) => v ? moment(v).format('YYYY-MM-DD HH:mm:ss') : ''
    },
    {
      name: 'Status',
      key: 'status',
      sortDirections: ['ascend', 'descend', null],
      filterMultiple: true,
      listOfFilter: this.statusList,
      filterFn: (status: string[], item: ExaminationOrder) => status.includes(item.status),
      format: (v) => ExaminationOrderStatusName[v]
    },
    {
      name: 'Processor',
      key: 'processor',
      sortFn: (a: ExaminationOrder, b: ExaminationOrder) => a.name.localeCompare(b.name),
      sortDirections: ['ascend', 'descend', null],
    },
    {
      name: 'Process Time',
      key: 'process_time',
      sortDirections: ['ascend', 'descend', null],
      sortOrder: null,
      sortFn: (a: ExaminationOrder, b: ExaminationOrder) => a.process_time - b.process_time,
      format: (v) => v ?moment(v).format('YYYY-MM-DD HH:mm:ss') : ''
    }
  ]
  constructor(
    private crowdS: CrowdService,
    private router: Router,
    private deviceService:DeviceService
  ) { }

  ngOnInit(): void {
  }

  clickItem(data: ExaminationOrder) {
    this.router.navigate([location.pathname + '/' + data.id])
  }
}
