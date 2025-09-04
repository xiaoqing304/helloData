import { Injectable } from '@angular/core';
import {NzModalService} from 'ng-zorro-antd';
import {Observable} from 'rxjs';
import {AlarmEditComponent} from './alarm-edit/alarm-edit.component';
import {AlarmRecordsComponent} from './alarm-records/alarm-records.component';
import {TtI18nBase} from "../shared/i18n/tt-i18n.base";
import {I18nService} from "../core/services/i18n.service";
import {ReportEditComponent} from "./report-edit/report-edit.component";

@Injectable({
  providedIn: 'root'
})
export class AlarmModalService extends TtI18nBase {

  constructor(
    private modalService: NzModalService,
    protected i18nService: I18nService
  ) {
    super(i18nService)
  }

  showAlarmFormModal(
    props: {
      mode: 'New' | 'Edit' | 'Copy',
      metricName?: string,
      metricLocation?: string,
      compareOptions?: { label: string, value: string }[],
      id?: number,
      query?: any
    }
  ) {
    return new Observable<{status: string}>(subscriber => {
      const modal = this.modalService.create({
        nzTitle: this.i18nText(`alarm.modal.title.${props.mode || 'New'}`) || (props.mode === 'Edit' ? '修改报警规则' : '新建报警规则'),
        nzContent: AlarmEditComponent,
        nzComponentParams: props,
        nzWidth: 1000,
        nzMaskClosable: false,
        nzFooter: [
          {
            label: this.i18nText('modal.form.cancel') || '取消',
            onClick() {
              modal.close();
              subscriber.next({status: 'CANCEL'});
              subscriber.complete();
            }
          },
          {
            label: this.i18nText('modal.form.ok') || '确认',
            type: 'primary',
            onClick(componentInstance) {
              this.loading = true;
              componentInstance.submit(success => {
                this.loading = false;
                if (success) {
                  modal.close();
                  subscriber.next({status: 'SUCCESS'});
                  subscriber.complete();
                } else {
                  subscriber.next({status: 'FAILED'});
                }
              });
            }
          }
        ]
      });
    });
  }

  showRecordsModal(
    alarmId: number
  ) {
    return new Observable(subscriber => {
      const modal = this.modalService.create({
        nzTitle: this.i18nText('alarm.modal.records.Title') || '历史报警记录',
        nzContent: AlarmRecordsComponent,
        nzComponentParams: {alarmId},
        nzWidth: 1000,
        nzFooter: [
          {
            label: this.i18nText('modal.form.close') || '关闭',
            onClick() {
              modal.close();
              subscriber.next({status: 'CANCEL'});
              subscriber.complete();
            }
          }
        ]
      });
    });
  }

  showReporterFormModal(
    props: {
      dashboard?: string,
      dashboardName?: string,
      id?: number,
    }
  ) {
    return new Observable<{status: string}>(subscriber => {
      const modal = this.modalService.create({
        nzTitle: (props.id ? '修改报告推送规则' : '新建报告推送'),
        nzContent: ReportEditComponent,
        nzComponentParams: props,
        nzWidth: 1000,
        nzMaskClosable: false,
        nzFooter: [
          {
            label: this.i18nText('modal.form.cancel') || '取消',
            onClick() {
              modal.close();
              subscriber.next({status: 'CANCEL'});
              subscriber.complete();
            }
          },
          {
            label: this.i18nText('modal.form.ok') || '确认',
            type: 'primary',
            onClick(componentInstance) {
              this.loading = true;
              componentInstance.submit(success => {
                this.loading = false;
                if (success) {
                  modal.close();
                  subscriber.next({status: 'SUCCESS'});
                  subscriber.complete();
                } else {
                  subscriber.next({status: 'FAILED'});
                }
              });
            }
          }
        ]
      });
    });
  }

}
