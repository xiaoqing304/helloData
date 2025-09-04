import {Directive, ElementRef, EventEmitter, HostBinding, Input, NgZone, OnDestroy, Output} from '@angular/core';
import {DragDropService} from "./drag-drop.service";
import {Subscription} from "rxjs";
import throttle from 'lodash/throttle'
import {getPos} from "./util";
import {DragEvent} from "./interface";

@Directive({
  selector: '[appDrop]',
})
export class DropDirective implements OnDestroy {

  @Input('appDrop') dragKey: string;
  @Output() onDrop = new EventEmitter<DragEvent>();
  private dropSubs: Subscription[];
  private startPosition: string;
  private tipNode: HTMLElement;
  private inContainer = false;
  constructor(
    private el: ElementRef<HTMLElement>,
    private dragDropService: DragDropService,
    private ngZone: NgZone
  ) {
    ngZone.runOutsideAngular(() => {
      this.initListener()
    })
  }

  ngOnDestroy() {
    while (this.dropSubs?.length) {
      this.dropSubs.shift().unsubscribe();
    }
  }

  initListener() {
    const endSub = this.dragDropService.onDragEnd.subscribe(ev => {
      if (this.inContainer && (!this.dragKey || ev.key === this.dragKey)) {
        this.onDrop.emit(ev);
        setTimeout(() => {
          this.clearTipNode();
        }, 100)
      }
    });
    const moveSub = this.dragDropService.onDragMove.subscribe(ev => {
      if (this.dragDropService.onDrag && (this.dragKey || this.dragKey === ev.key)) {
        this.mouseMoveHandler(ev);
      }
    });
    this.dropSubs = [endSub, moveSub];
  }

  private mouseMoveHandler = throttle((ev: DragEvent) => {
    this.checkInContainer(ev.event);
    if (this.inContainer) {
      this.setTipNode();
    } else {
      this.clearTipNode();
    }
  }, 50)

  private setTipNode() {
    if (!this.tipNode) {
      this.tipNode = document.createElement('div');
      this.tipNode.style.cssText = `
        position: absolute;
        z-index: 1;
        top: 0;
        left: 0;
        width: 100%;
        height: 100%;
        box-shadow: 0 0 10px 0 inset rgba(0, 0, 0, .3);
      `;
      const startPosition = getComputedStyle(this.el.nativeElement)?.position;
      if (!['absolute', 'relative', 'fixed', 'sticky'].includes(this.startPosition)) {
        this.startPosition = startPosition;
        this.el.nativeElement.style.position = 'relative';
      }
      this.el.nativeElement.appendChild(this.tipNode);
    }
  }
  private clearTipNode() {
    if (this.tipNode) {
      if (this.startPosition) {
        this.el.nativeElement.style.position = this.startPosition;
        this.startPosition = null;
      }
      this.tipNode.remove();
      this.tipNode = null;
    }
  }

  checkInContainer(ev: TouchEvent | MouseEvent) {
    const {top, left, right, bottom} = this.el.nativeElement.getBoundingClientRect()
    const {x, y} = getPos(ev);
    this.inContainer = x >= left && x <= right && y >= top && y <= bottom;
  }
}
