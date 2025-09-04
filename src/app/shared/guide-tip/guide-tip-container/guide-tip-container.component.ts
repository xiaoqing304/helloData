import {
  AfterViewInit,
  Component, ComponentRef,
  ElementRef,
  EventEmitter,
  Input,
  OnInit,
  Output,
  TemplateRef, Type,
  ViewChild
} from '@angular/core';
import {PositionInfo, TipBtnConf} from "../guide-tip.type";
import {CdkPortalOutlet, ComponentPortal} from "@angular/cdk/portal";

const BACKGROUND_COLOR = 'rgba(0, 0, 0, .35)';

@Component({
  selector: 'app-guide-tip-container',
  templateUrl: './guide-tip-container.component.html',
  styleUrls: ['./guide-tip-container.component.css']
})
export class GuideTipContainerComponent<T = any> implements OnInit, AfterViewInit {

  tipPos: {[k: string]: string} = {};
  arrowLeft: string;
  arrowClass: string;
  contentPortal: ComponentPortal<T>
  contentComponentInstance: T;

  private contentComponent: Type<T>;
  @Input() showMask: boolean;
  @Input() nonePointerEvents: boolean;
  @Input() hollow: boolean;
  @Input() positionInfo: PositionInfo;
  @Input() title: string;
  @Input() content: string;
  @Input() icon: string;
  @Input() iconTemplate: TemplateRef<any>;
  @Input() footerButtons: TipBtnConf<T>[] = [];
  @Input() set customContent (v: Type<T> ) {
    if (!v) return;
    this.contentComponent = v
    this.contentPortal = new ComponentPortal<T>(v)
    setTimeout(() => {
      this.contentComponentInstance = (<ComponentRef<T>>this.cdkPortalOutlet.attachedRef).instance
    })
  }; get customContent () {
    return this.contentComponent
  }
  @Output() onClickContent = new EventEmitter();
  @Output() close = new EventEmitter();
  @ViewChild('tipWrap') tipWrap: ElementRef;
  @ViewChild(CdkPortalOutlet) cdkPortalOutlet: CdkPortalOutlet;
  constructor() { }

  get wrapStyles () {
    if (this.positionInfo && this.hollow) {
      const {top, left, width, height} = this.positionInfo
      return {
        background: 'transparent',
        boxSizing: 'content-box',
        borderWidth: `${top > 1 ?  top - 1 : 0}px 100vw 100vh ${left > 1 ? left - 1 : 0}px`,
        borderStyle: 'solid',
        borderColor: BACKGROUND_COLOR,
        width: width + 1 + 'px',
        height: height + 1 + 'px',
        pointerEvents: this.nonePointerEvents ? 'none' : 'auto'
      }
    } else {
      return {
        background: this.showMask ? BACKGROUND_COLOR : 'transparent',
        pointerEvents: this.nonePointerEvents ? 'none' : 'auto'
      }
    }
  }

  get hasContent() {
    return this.icon || this.title || this.content || this.iconTemplate || this.customContent
  }

  ngOnInit() {
  }

  ngAfterViewInit() {
    setTimeout(() => {
     this.updatePosition()
   })
  }

  clickTarget(ev) {
    console.log('click content')
    this.onClickContent.emit(ev)
  }


  updatePosition() {
    if (!this.hasContent) {
      return
    }
    const {top, left, width, height} = this.positionInfo
    const windowW = window.innerWidth;
    const windowH = window.innerHeight;
    const w = this.tipWrap.nativeElement.offsetWidth;
    const h = this.tipWrap.nativeElement.offsetHeight;
    let l = left + width / 2 - w / 2
    l = l < 0 ? 0 : l > windowW - w ? windowW - w : l;
    const arrowLeft = left - l + width / 2
    this.arrowLeft = arrowLeft + 'px'
    const isTop = windowH - height - top > h
    this.tipPos = {
      top: (isTop ? top + height + 8 : top - h - 8) + 'px',
      left: l + 'px'
    }
    this.arrowClass = isTop ? 'top' : 'bottom';
  }

  clickFooterBtn(btn: TipBtnConf<T>, ev) {
    if(btn.onClick) {
      const res = btn.onClick(this.contentComponentInstance)
      if (res instanceof Promise) {
        res.then(v => {
          if (v) this.close.emit()
        })
      } else {
        if (res) this.close.emit()
      }
    } else {
      this.close.emit()
    }
  }

}
