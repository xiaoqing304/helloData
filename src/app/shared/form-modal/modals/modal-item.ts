import {ComponentRef, EventEmitter, Type} from "@angular/core";
import {Subscription} from "rxjs";
import {ModalConfig, ModalInfo} from "../form-modal.type";

let id = 0;
export class ModalItem {
  private subscriptions: Subscription[] = [];
  readonly id: number = id++;
  componentRef: ComponentRef<any>;
  visible: boolean = true;

  constructor (
    public Component: Type<any>,
    public modalInfo: ModalInfo,
    public config: ModalConfig = {},
    defaultVisible?: boolean
  ) {
    if (defaultVisible !== undefined) this.visible = defaultVisible
  }

  componentCreated () {
    this.initOutPut();
    if (this.visible) this.show()
  }

  show() {
    this.visible = true
    if (this.componentRef) this.componentRef.instance.visible = true;
  }

  hide() {
    this.visible = false;
    if (this.componentRef) this.componentRef.instance.visible = false;
  }

  initOutPut () {
    const {instance} = this.componentRef
    Object.keys(instance).forEach(key => {
      if (instance[key] instanceof EventEmitter) {
        (<EventEmitter<any>>instance[key]).subscribe(val => {
          const fn = this.modalInfo.on && this.modalInfo.on[key];
          fn && fn(val)
        })
      }
    })
  }

  update (modalInfo: ModalInfo, config?: ModalConfig) {
    Object.assign(this.modalInfo, modalInfo)
    Object.assign(this.config, config || {})
  }

  destroy () {
    while (this.subscriptions.length) {
      this.subscriptions.shift().unsubscribe()
    }
    this.componentRef.destroy()
  }
}
