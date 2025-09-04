import {
  AfterViewInit,
  Directive,
  ElementRef,
  Input, OnChanges,
  OnDestroy, OnInit,
} from '@angular/core';
import {GuideTipService} from "./guide-tip.service";
import {GuideTipGroup, Tip} from "./base";
import {GuideTipConf} from "./guide-tip.type";
import {FullscreenOverlayContainer, Overlay} from "@angular/cdk/overlay";
import {ComponentPortal} from "@angular/cdk/portal";
import {GuideTipContainerComponent} from "./guide-tip-container/guide-tip-container.component";
import {type} from "os";

@Directive({
  selector: '[appGuideTip]'
})
export class GuideTipDirective implements OnChanges, OnInit, OnDestroy, AfterViewInit {

  private showAfterVal: boolean;
  component: GuideTipContainerComponent;
  @Input('appGuideTip') tipGroup: string;
  @Input() tipKey: string;
  @Input() set showAfter (v: boolean) {
    this.showAfterVal = v
    if (v) {
      this.initTip();
    }
  }; get showAfter() {
    return this.showAfterVal
  }
  constructor(
    private guideTipService: GuideTipService,
    private overlay: Overlay,
    public elementRef: ElementRef
  ) {
  }


  ngOnInit() {
  }

  ngOnDestroy() {
    this.guideTipService.unloadDirectiveInstance(this.tipGroup, this.tipKey, this);
  }

  ngOnChanges(changes) {
  }

  ngAfterViewInit() {
    if (this.showAfterVal === undefined) {
      this.initTip()
    }
  }

  initTip() {
    this.guideTipService.registerDirectiveInstance(this.tipGroup, this.tipKey, this);
  }

  showTip(options: GuideTipConf) {
    setTimeout(() => {
      this.createComponent(options)
    })
  }

  closeTip() {
  }

  createComponent(options: GuideTipConf) {
    const {left, top, width, height} = this.elementRef.nativeElement.getBoundingClientRect()
    const inputs = {...options, positionInfo: {left, top, width, height}, hollow: true}
    const overlayRef = this.overlay.create();
    const protal = new ComponentPortal(GuideTipContainerComponent)
    this.component = overlayRef.attach(protal).instance;
    Object.assign(this.component, inputs)
    setTimeout(() => this.component.updatePosition())
  }

  registerListener() {
    this.component.close.subscribe(v => {

    })
    this.component.onClickContent.subscribe(v => {

      }
    )
  }

}

const createContainerInputs = (val: any) => {
  return [
    'showMask', 'title', 'content', 'icon',
    'iconTemplate', 'footerButtons', 'customContent'
  ].reduce((res, k) => {
    if (val && val[k] !== undefined && val[k] !== null) {
      res[k] = val[k]
    }
    return res
  }, {})
}
