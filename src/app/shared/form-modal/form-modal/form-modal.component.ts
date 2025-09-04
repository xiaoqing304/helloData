import {AfterViewInit, Component, ComponentFactoryResolver, OnInit, ViewChild} from '@angular/core';
import {ModalItem} from "../modals/modal-item";
import {ModalHostDirective} from "../modal-host.directive";
import {FormModalService} from "../form-modal.service";

@Component({
  selector: 'app-form-modal',
  templateUrl: './form-modal.component.html',
  styleUrls: ['./form-modal.component.css']
})
export class FormModalComponent implements AfterViewInit {
  modals: ModalItem[] = [];

  @ViewChild(ModalHostDirective) modalViews: ModalHostDirective;
  constructor(
    private formModalService: FormModalService,
    private componentFactoryResolver: ComponentFactoryResolver
  ) { }

  ngAfterViewInit() {
    this.formModalService.components$.subscribe(modals => {
      this.modalComponentsChange(modals)
    })
  }

  modalComponentsChange (modals) {
    this.modals = modals;
    modals.forEach((modalItem, index) => {
      this.loadComponent(modalItem, index)
    });
    this.removeDeactivatedView()
  }

  loadComponent (modalItem: ModalItem, index: number) {
    const {componentRef, Component, modalInfo} = modalItem;
    const {on, ...componentInput} = modalInfo;
    const {viewContainerRef} = this.modalViews;

    if (!componentRef) {
      // 不在视图中时创建组件
      const componentFactory = this.componentFactoryResolver.resolveComponentFactory(Component);
      modalItem.componentRef = viewContainerRef.createComponent(componentFactory, index);
      Object.assign(modalItem.componentRef.instance, componentInput)
      modalItem.componentCreated()
    } else {
      // component 已经在视图中时，判断位置是否正确。
      const idx = viewContainerRef.indexOf(componentRef.hostView);
      if (index !== idx) { // 不相等则移动
        viewContainerRef.move(componentRef.hostView, index)
      }
      Object.assign(componentRef.instance, componentInput)
    }
  }

  removeDeactivatedView () {
    const {viewContainerRef} = this.modalViews;
    // 上一步中已将modals与对应viewRef的顺序保持一致，在移除多余的viewRef
    while (this.modals.length < viewContainerRef.length) {
      viewContainerRef.remove() // 默认删除最后一个
    }
  }
}
