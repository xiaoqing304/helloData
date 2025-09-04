import {Injectable} from '@angular/core';
import {BehaviorSubject, Observable} from "rxjs";
import {ModalConfig, ModalInfo, ModalType, Mode} from "./form-modal.type";
import {ModalItem} from "./modals/modal-item";
import {MetricEditModalComponent} from "./modals/metric-edit-modal/metric-edit-modal.component";
import {FunnelEditModalComponent} from "./modals/funnel-edit-modal/funnel-edit-modal.component";
import {CommonService} from "../../core/services/common.service";
import {NzModalService} from "ng-zorro-antd";
import {FilterEditComponent} from "./modals/filter-edit/filter-edit.component";
import {ShareModalComponent} from "./modals/share-modal/share-modal.component";
import {TtI18nBase} from "../i18n/tt-i18n.base";
import {I18nService} from "../../core/services/i18n.service";
import {AskFormComponent} from "./modals/ask-form/ask-form.component";
import {CohortFormModalComponent} from "./modals/cohort-form-modal/cohort-form-modal.component";
import {CrowdFormComponent} from "./modals/crowd-form/crowd-form.component";
import {DashboardChartFormModalComponent} from "./modals/dashboard-chart-form-modal/dashboard-chart-form-modal.component";
import {DashboardFormComponent} from "./modals/dashboard-form/dashboard-form.component";
import {DatabaseFormComponent} from "./modals/database-form/database-form.component";
import {TableType} from "../../interface/database";
import {LinkLookupComponent} from "./modals/database-form/link-lookup/link-lookup.component";
import {CategoryId, MetricType, TableField} from "../../interface/base";
import {TableFieldFormComponent} from "./modals/table-field-form/table-field-form.component";
import {PermissionFormComponent} from "./modals/permission-form/permission-form.component";
import {PublicUserFormModalComponent} from './modals/public-user-form-modal/public-user-form-modal.component';
import {UserTabModalComponent} from './modals/user-tab-modal/user-tab-modal.component';
import { CalculationModalComponent } from 'src/app/routes/meta/calculation-index/calculation-modal/calculation-modal.component';
import { MetricService } from 'src/app/core/services/metric.service';
import {NzSafeAny} from "ng-zorro-antd/core/types";
import {ConfirmType, ModalOptions} from "ng-zorro-antd/modal/modal-types";
import {NzModalRef} from "ng-zorro-antd/modal/modal-ref";
const modalComponentMap = {
  [ModalType.Metric]: MetricEditModalComponent,
  [ModalType.Funnel]: FunnelEditModalComponent,
  [ModalType.Dashboard]: DashboardFormComponent,
  [ModalType.DashboardChart]: DashboardChartFormModalComponent,
  [ModalType.Original]:PublicUserFormModalComponent
}

@Injectable({
  providedIn: 'root'
})
export class FormModalService extends TtI18nBase {
  componentList: ModalItem[] = [];
  components$: BehaviorSubject<ModalItem[]> = new BehaviorSubject(this.componentList);
  private entityConfig = {
    [CategoryId.公共字段]:this.showPublicUserFormModal.bind(this),
    [CategoryId.用户属性]:this.showUserTabFormModal.bind(this),
    [CategoryId.预定义指标]: this.showMetricModal.bind(this, 'New', {defaultMetricType: MetricType.Custom}),
    [CategoryId.个体指标]: this.showMetricModal.bind(this, 'New', {defaultMetricType: MetricType.PerActor}),
    [CategoryId.计算指标Or复合指标]: this.showMetricModal.bind(this, 'New', {isCompound: true}),
    [CategoryId.漏斗指标]: this.showFunnelModal.bind(this, 'New'),
    [CategoryId.常用筛选]: this.showFilterModal.bind(this),
  }

  constructor(
    private commonService: CommonService,
    private modalService: NzModalService,
    protected i18nService: I18nService,
    private metricService:MetricService
  ) {
    super(i18nService)
  }

  show(
    type: ModalType,
    info: { mode?: Mode, on?: { [k: string]: (event) => void }, [key: string]: any },
    config: ModalConfig = {}
  ) {
    let modalInstance: ModalItem;
    if (config.createNew) {
      modalInstance = new ModalItem(modalComponentMap[type], <ModalInfo>info, config)
    } else {
      // 利用存在视图中的实例
      const freeModalIdx = this.componentList.findIndex(modalItem => modalItem.Component === modalComponentMap[type] && !modalItem.visible)
      if (freeModalIdx < 0) {
        modalInstance = new ModalItem(modalComponentMap[type], <ModalInfo>info, config)
      } else {
        modalInstance = this.componentList.splice(freeModalIdx, 1)[0]
        modalInstance.update(<ModalInfo>info, config)
        setTimeout(() => modalInstance.show())
      }
    }
    this.componentList.push(modalInstance)
    this.components$.next([...this.componentList])
    return modalInstance.id
  }

  hide(type: ModalType, id?: ModalItem['id']) {
    if (id) {
      const modal = this.componentList.find(i => i.id === id)
      if (modal) this.hideModal(modal)
    } else {
      const modals = this.componentList.filter(i => i.Component === modalComponentMap[type])
      modals.forEach((modalItem, index) => {
        // 删除多余实例减小开销
        this.hideModal(modalItem, index > 0)
      })
    }
  }

  private hideModal(modalItem: ModalItem, destroy?: boolean) {
    modalItem.hide()
    if (modalItem.config.destroyAfterHidden || destroy) {
      const idx = this.componentList.indexOf(modalItem)
      this.componentList.splice(idx)
      setTimeout(() => {
        modalItem.destroy()
      })
    }
  }

  isEntity(categoryId:string): boolean {
    // return !!this.entityConfig[name];
     return Object.keys(this.entityConfig).includes(categoryId)
  }

  showEntityFormModal(name: string, tableId: number): Observable<{ status: 'Success' | 'Error' | 'Cancel'}> {
    return this.entityConfig[name](+tableId)
  }

  showMetricModal(mode: Mode = 'New', metricId?: string | number | { id: string | number, isCompound: boolean, defaultMetricType?: MetricType }, useTable?: number) {
    let isCompound = false
    let defaultMetricType = MetricType.PerActor;
    const tableId = useTable || undefined;
    if (metricId && typeof metricId === 'object') {
      defaultMetricType = metricId.defaultMetricType || MetricType.PerActor;
      isCompound = metricId.isCompound
      metricId = metricId.id
    }
    return new Observable<{ status: 'Success' | 'Error' | 'Cancel', hide?: () => void }>(subscriber => {
      const id = this.show(ModalType.Metric, {
        metricId,
        tableId,
        isCompound,
        defaultMetricType,
        mode,
        on: {
          cancel: () => {
            subscriber.next({status: 'Cancel'})
            subscriber.complete()
            this.hide(ModalType.Metric, id)
          },
          requestError: () => {
            subscriber.next({
              status: 'Error',
              hide: () => {
                this.hide(ModalType.Metric, id)
                subscriber.complete()
              }
            })
          },
          requestSuccess: () => {
            subscriber.next({status: 'Success'})
            subscriber.complete()
            this.hide(ModalType.Metric, id)
          }
        }
      })
    })
  }

  showFunnelModal(mode: Mode = 'New', funnelId?: string | number) {
    return new Observable<{ status: 'Success' | 'Error' | 'Cancel', data?: any, hide?: () => void }>(subscriber => {
      const tableId = mode === 'New' && funnelId || undefined;
      const id = this.show(ModalType.Funnel, {
        id: mode === 'New' ? null : funnelId,
        tableId,
        mode,
        on: {
          cancel: () => {
            subscriber.next({status: 'Cancel'})
            subscriber.complete()
            this.hide(ModalType.Funnel, id)
          },
          error: () => {
            subscriber.next({
              status: 'Error',
              hide: () => {
                this.hide(ModalType.Funnel, id)
                subscriber.complete()
              }
            })
          },
          success: (funnel: any) => {
            subscriber.next({status: 'Success', data: funnel})
            subscriber.complete()
            this.hide(ModalType.Funnel, id)
          }
        }
      })
    })
  }

  showDashboardChartModal(mode: Mode = 'New', chartQuery: any, chartLayout?: any, dashboardId?: string, chartId?: string) {
    return new Observable<{ status: 'Success' | 'Error' | 'Cancel', data?: any, hide?: () => void }>(subscriber => {
      const id = this.show(ModalType.DashboardChart, {
        chartQuery,
        chartLayout,
        dashboardId,
        chartId,
        mode,
        on: {
          cancel: () => {
            subscriber.next({status: 'Cancel'})
            subscriber.complete()
            this.hide(ModalType.DashboardChart, id)
          },
          requestError: () => {
            subscriber.next({
              status: 'Error',
              hide: () => {
                this.hide(ModalType.DashboardChart, id)
                subscriber.complete()
              }
            })
          },
          requestSuccess: (data: any) => {
            subscriber.next({status: 'Success', data})
            subscriber.complete()
            this.hide(ModalType.DashboardChart, id)
          }
        }
      })
    })
  }

  showDashboardModal(mode: 'Edit' | 'Copy' = 'Edit', dashboardId?: string) {
    return new Observable<{ status: 'Success' | 'Error' | 'Cancel', data?: any, hide?: () => void }>(subscriber => {
      const id = this.show(ModalType.Dashboard, {
        dashboardId,
        mode,
        on: {
          cancel: () => {
            subscriber.next({status: 'Cancel'})
            subscriber.complete()
            this.hide(ModalType.Dashboard, id)
          },
          requestError: () => {
            subscriber.next({
              status: 'Error',
              hide: () => {
                this.hide(ModalType.Dashboard, id)
                subscriber.complete()
              }
            })
          },
          requestSuccess: (data: any) => {
            subscriber.next({status: 'Success', data})
            subscriber.complete()
            this.hide(ModalType.Dashboard, id)
          }
        }
      })
    })
  }

  showFilterModal(data?: any, isCopy?: boolean) {
    return new Observable<{ status: 'CANCEL' | 'SUCCESS' | 'FAILED' }>(subscriber => {
      const modal = this.modalService.create({
        nzTitle: data?.id && !isCopy ? 'Edit Filter' : 'New Filter',
        nzContent: FilterEditComponent,
        nzComponentParams: {id: data?.id, isCopy, tableId: typeof data === 'number' && data || undefined},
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
            disabled: !isCopy && data && data.creator !== this.commonService.username && !this.commonService.isSuperman(),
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

  showCohortModal(data?: any, isCopy?: boolean) {
    return new Observable<{ status: 'CANCEL' | 'SUCCESS' | 'FAILED' }>(subscriber => {
      const modal = this.modalService.create({
        nzTitle: data?.id && !isCopy ? this.i18nText('cohort.modal.title.edit') : this.i18nText('cohort.modal.title.create'),
        nzContent: CohortFormModalComponent,
        nzComponentParams: {id: data?.id, isCopy},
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
            disabled: !isCopy && data && data.creator !== this.commonService.username && !this.commonService.isSuperman(),
            type: 'primary',
            onClick(componentInstance) {
              this.loading = true;
              componentInstance.submit().subscribe(v => {
                this.loading = false;
                modal.close();
                subscriber.next({status: 'SUCCESS'});
                subscriber.complete();
              }, error => {
                this.loading = false;
                subscriber.next({status: 'FAILED'});
              });
            }
          }
        ]
      });
    });
  }

  showCrowdModal(data?: any, isCopy?: boolean) {
    return new Observable<{ status: 'CANCEL' | 'SUCCESS' | 'FAILED' }>(subscriber => {
      const modal = this.modalService.create({
        nzTitle: data?.id && !isCopy ? this.i18nText('crowd.form.title.edit') : this.i18nText('crowd.form.title.new'),
        nzContent: CrowdFormComponent,
        nzComponentParams: {crowdId: data?.id, forCopy: isCopy},
        nzWidth: 1080,
        nzMaskClosable: true,
        nzWrapClassName: 'crowd-form-modal-wrap',
        nzFooter: null
      });
      modal.componentInstance.onClickBack.subscribe(v => {
        modal.close();
        subscriber.next({status: 'CANCEL'});
        subscriber.complete();
      })
      modal.componentInstance.onClickSave.subscribe(v => {
        if (v) {
          modal.close();
          subscriber.next({status: 'SUCCESS'});
          subscriber.complete();
        } else {
          subscriber.next({status: 'FAILED'});
        }
      })
    });
  }
  showDataBaseModal(data?: any) {
    return new Observable<{ status: 'CANCEL' | 'SUCCESS' | 'FAILED' }>(subscriber => {
      const modal = this.modalService.create({
        nzTitle: data?.id ? this.i18nText('crowd.form.title.edit') : this.i18nText('crowd.form.title.new'),
        nzContent: DatabaseFormComponent,
        nzComponentParams: {tableId: data?.id},
        nzWidth: 1280,
        nzMaskClosable: true,
        nzOnOk: (instance) => {
          modal.updateConfig({nzOkLoading: true});
          instance.submit().subscribe(v => {
            console.log(v);
            modal.updateConfig({nzOkLoading: false});
            modal.close();
            modal.destroy();
            subscriber.next({status: 'SUCCESS'});
            subscriber.complete();
          }, err => {
            console.log(err);
            modal.updateConfig({nzOkLoading: false});
            subscriber.next({status: 'FAILED'});
          })
          return false;
        },
        nzOnCancel: () => {
            modal.close();
            modal.destroy();
            subscriber.next({status: 'CANCEL'});
            subscriber.complete();
        },

      });
    });
  }
  showLinkLookupTableModal(id: number) {
    return new Observable<{ status: 'CANCEL' | 'SUCCESS' | 'FAILED' }>(subscriber => {
      const modal = this.modalService.create({
        nzTitle: '关联维度表',
        nzContent: LinkLookupComponent,
        nzComponentParams: {leftId: id},
        nzWidth: 1280,
        nzMaskClosable: true,
        nzOnOk: (instance) => {
          modal.updateConfig({nzOkLoading: true});
          instance.submit().subscribe(v => {
            console.log(v);
            modal.updateConfig({nzOkLoading: false});
            modal.close();
            modal.destroy();
            subscriber.next({status: 'SUCCESS'});
            subscriber.complete();
          }, err => {
            console.log(err);
            modal.updateConfig({nzOkLoading: false});
            subscriber.next({status: 'FAILED'});
          })
          return false;
        },
        nzOnCancel: () => {
            modal.close();
            modal.destroy();
            subscriber.next({status: 'CANCEL'});
            subscriber.complete();
        },

      });
    });
  }

  showTableFieldModal(tableId: number, field?: TableField) {
    return new Observable<{ status: 'CANCEL' | 'SUCCESS' | 'FAILED' }>(subscriber => {
      const modal = this.modalService.create({
        nzTitle: field ? (this.i18nText('meta.modal.title.Edit Column') || 'Edit Column') : this.i18nText('meta.modal.title.New Derived Column') || 'New Derived Column',
        nzContent: TableFieldFormComponent,
        nzComponentParams: {tableId: tableId, fieldId: field?.id},
        nzWidth: 680,
        nzMaskClosable: true,
        nzWrapClassName: 'crowd-form-modal-wrap',
        nzFooter: null,
        nzOnCancel() {
          subscriber.next({status: 'CANCEL'});
          subscriber.complete();
        }
      });
      modal.componentInstance.hideModal = (status) => {
        modal.close();
        subscriber.next({status});
        subscriber.complete();
      }
    });
  }

  showPermissionModal(dashboardId: string) {
    return new Observable<{ status: 'CANCEL' | 'SUCCESS' | 'FAILED' }>(subscriber => {
      const modal = this.modalService.create({
        nzTitle: '权限设置',
        nzContent: PermissionFormComponent,
        nzComponentParams: {dashboardId},
        nzWidth: 880,
        nzMaskClosable: true,
        nzOnOk(instance) {
          modal.updateConfig({nzOkLoading: true})
          instance.save().subscribe(v => {
            modal.updateConfig({nzOkLoading: false})
            modal.destroy();
            subscriber.next({status: "SUCCESS"})
            subscriber.complete();
          }, err => {
            subscriber.next({status: "FAILED"})
            subscriber.error(err)
          })
        },
        nzOnCancel() {
          modal.destroy();
          subscriber.next({status: "CANCEL"})
          subscriber.complete();
        }
      });
    });
  }

  showAskModal() {
    return new Observable<{ status: 'CANCEL' | 'SUCCESS' | 'FAILED' }>(subscriber => {
      const modal = this.modalService.create({
        nzTitle: 'ASK',
        nzContent: AskFormComponent,
        nzComponentParams: {},
        nzWidth: 1000,
        nzMaskClosable: false,
        nzOnCancel: () => {
          modal.close();
          subscriber.next({status: 'CANCEL'});
          subscriber.complete();
        },
        nzFooter: []
      });
    });
  }


  showShareModal(shareUrl: string, title?: string) {
    this.modalService.create({
      nzTitle: title || 'Share',
      nzContent: ShareModalComponent,
      nzComponentParams: {shareUrl},
      nzWidth: 600,
      nzMaskClosable: false,
      nzFooter: null
    })
  }

  showPublicUserFormModal(title?: string){
    return new Observable<{ status: 'CANCEL' | 'SUCCESS' | 'FAILED' }>(subscriber => {
      const modal = this.modalService.create({
        nzTitle: '公共字段',
        nzContent: PublicUserFormModalComponent,
        nzWidth: 800,
        nzMaskClosable: true,
        nzOnOk(instance) {
          modal.updateConfig({nzOkLoading: true})
          instance.submitForm().subscribe(v => {
            modal.updateConfig({nzOkLoading: false})
            modal.destroy();
            subscriber.next({status: "SUCCESS"})
            subscriber.complete();
          }, err => {
            subscriber.next({status: "FAILED"})
            subscriber.error(err)
          })
        },
        nzOnCancel() {
          modal.destroy();
          subscriber.next({status: "CANCEL"})
          subscriber.complete();
        }
      });
    });
  }

  showUserTabFormModal(title?: string){
    return new Observable<{ status: 'CANCEL' | 'SUCCESS' | 'FAILED' }>(subscriber => {
      const modal = this.modalService.create({
        nzTitle: '用户属性',
        nzContent: UserTabModalComponent,
        nzWidth: 800,
        nzMaskClosable: true,
        nzOnOk(instance) {
          modal.updateConfig({nzOkLoading: true})
          instance.submitForm().subscribe(v => {
            modal.updateConfig({nzOkLoading: false})
            modal.destroy();
            subscriber.next({status: "SUCCESS"})
            subscriber.complete();
          }, err => {
            subscriber.next({status: "FAILED"})
            subscriber.error(err)
          })
        },
        nzOnCancel() {
          modal.destroy();
          subscriber.next({status: "CANCEL"})
          subscriber.complete();
        }
      });
    });
  }

  showCompoundModal(id){
    return new Observable<{status: 'CANCEL' | 'SUCCESS' | 'FAILED'}>(subscriber =>{
      const modal = this.modalService.create({
        nzTitle: '编辑计算指标',
        nzWidth: 1200,
        nzContent: CalculationModalComponent,
        nzComponentParams: {id},
        nzOkLoading: false,
        nzOnOk: (instance: CalculationModalComponent) => {
          instance.submit().subscribe(v => {
            if (!v) {
              return;
            }
            modal.updateConfig({nzOkLoading: true});
            (id ? this.metricService.updateMetricV2(v) : this.metricService.createMetricV2(v))
              .subscribe((res) => {
                subscriber.next({status: "SUCCESS"})
                modal.close();
              }, err => {
                subscriber.next({status: "FAILED"})
                subscriber.error(err)
              })
          })
        },
        nzOnCancel() {
          modal.destroy();
          subscriber.next({status: "CANCEL"})
          subscriber.complete();
        }
      });
    })
  }

  createNzModal<T, R = NzSafeAny>(config: ModalOptions<T, R>): NzModalRef<T, R> {
    return this.modalService.create(config)
  }
  confirm<T>(options?: ModalOptions<T>, confirmType?: ConfirmType): NzModalRef<T> {
    return this.modalService.confirm(options, confirmType);
  }
}
