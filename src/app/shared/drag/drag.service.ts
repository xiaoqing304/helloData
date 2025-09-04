import {ElementRef, Injectable, NgZone, OnDestroy} from '@angular/core';
import {DragDropService} from "./drag-drop.service";
import {copyNode, getPos} from "./util";
import {DragDirective} from "./drag.directive";

let i = 0;
@Injectable()
export class DragService implements OnDestroy {

  private id = i++;
  private isCurrentDrag: boolean;
  private dragMoveNode: HTMLElement;
  private dragInstance: DragDirective;
  private dragElement: ElementRef;
  private controlElement: HTMLElement;
  private nodeStartPos: {x: number, y: number};
  private startPos: {x: number, y: number};
  private startEvent: MouseEvent | TouchEvent;
  private timer;
  constructor(
    private dragDropService: DragDropService,
    private ngZone: NgZone
  ) { }

  ngOnDestroy() {
    this.cleanEvents();
    this.dragMoveNode?.remove();
    this.dragMoveNode = null;
    this.controlElement = null;
    this.dragElement = null;
    clearTimeout(this.timer);
  }

  setDragElement(el: ElementRef, dragDirectiveInstance: DragDirective) {
    this.dragElement = el;
    this.dragInstance = dragDirectiveInstance;
  }

  setControl(el?: ElementRef) {
    if (this.controlElement) {
      return;
    }
    if (el?.nativeElement) {
      this.controlElement = el.nativeElement
    } else {
      this.controlElement = this.dragElement.nativeElement;
    }
    this.ngZone.runOutsideAngular(() => {
      this.bindEvents();
    })
  }

  bindEvents() {
    this.controlElement.addEventListener('touchstart', this.onMouseDown);
    this.controlElement.addEventListener('mousedown', this.onMouseDown);
    this.bindMove();
  }

  cleanEvents() {
    this.controlElement.removeEventListener('touchstart', this.onMouseDown);
    this.controlElement.removeEventListener('mousedown', this.onMouseDown);
    this.clearMove();
  }

  bindMove() {
    window.addEventListener('touchmove', this.onMouseMove);
    window.addEventListener('mousemove', this.onMouseMove);
    window.addEventListener('touchend', this.onMouseUp);
    window.addEventListener('mouseup', this.onMouseUp);
  }
  clearMove() {
    window.removeEventListener('touchmove', this.onMouseMove);
    window.removeEventListener('mousemove', this.onMouseMove);
    window.removeEventListener('touchend', this.onMouseUp);
    window.removeEventListener('mouseup', this.onMouseUp);
  }

  private onMouseDown = (ev) => {
    this.startPos = getPos(ev);
    this.startEvent = ev;
    this.dragMoveNode?.remove();
    clearTimeout(this.timer);
    this.timer = setTimeout(() => {
      this.triggerDragStart();
    }, this.dragInstance.tapDuration);
  }

  private onMouseMove = (ev) => {
    if (this.startEvent) {
      const {x, y} = getPos(ev);
      if (Math.abs(this.startPos.x - x) < 10 && Math.abs(this.startPos.y - y) < 10) {
        this.startEvent = ev;
      } else {
        clearTimeout(this.timer);
        this.startEvent = null;
      }
    }
    if (this.dragDropService.onDrag && this.isCurrentDrag) {
      ev.preventDefault();
      this.updatePos(ev);
    }
  }

  private onMouseUp = (ev) => {
    if (this.startEvent) {
      clearTimeout(this.timer);
      this.startEvent = null;
    }
    if (this.dragDropService.onDrag && this.isCurrentDrag) {
      this.isCurrentDrag = false;
      this.dragMoveNode?.remove();
      this.dragMoveNode = null;
      this.dragDropService.dragEnd({
        key: this.dragInstance.dragKey,
        event: ev,
        position: getPos(ev),
        data: this.dragInstance.dragData
      });
    }
  }

  private triggerDragStart() {
    this.isCurrentDrag = true;
    this.dragDropService.dragStart({
      key: this.dragInstance.dragKey,
      event: this.startEvent,
      position: getPos(this.startEvent),
      data: this.dragInstance.dragData
    });
    this.startEvent = null;
    this.creatDragElement();
  }

  private creatDragElement() {
    const {left, top, width, height} = this.dragElement.nativeElement.getBoundingClientRect();
    const clonedNode = copyNode(this.dragElement.nativeElement);
    const dragMoveNode = document.createElement('div');
    dragMoveNode.className += ' ' + (this.dragInstance.wrapClass || '')
    dragMoveNode.style.cssText = `
      position: fixed;
      top: ${top}px;
      left: ${left}px;
      width: ${width}px;
      height：${height}px;
      z-index: 99;
      user-select: none;
      box-shadow: 0 0 6px -2px rgba(0, 0, 0, .5);
      background: #fff;
    ` + (this.dragInstance.wrapStyle || '');
    this.nodeStartPos = {x: left, y: top};
    dragMoveNode.appendChild(clonedNode);
    document.body.appendChild(dragMoveNode);
    this.dragMoveNode = dragMoveNode;
  }

  private updatePos(ev) {
    if (!this.dragMoveNode) {
      return;
    }
    const {x, y} = getPos(ev);
    const dx = x - this.startPos.x;
    const dy = y - this.startPos.y;
    this.dragMoveNode.style.top = this.nodeStartPos.y + dy + 'px';
    this.dragMoveNode.style.left = this.nodeStartPos.x + dx + 'px';
    this.dragDropService.dragMove({
      key: this.dragInstance.dragKey,
      event: ev,
      data: this.dragInstance.dragData,
      position: {
        y: this.nodeStartPos.y + dy,
        x: this.nodeStartPos.x + dx,
        width: this.dragMoveNode.offsetWidth,
        height: this.dragMoveNode.offsetHeight
      }
    });
  }

}
