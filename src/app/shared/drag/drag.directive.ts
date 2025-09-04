import {
  AfterViewInit,
  Directive,
  ElementRef,
  EventEmitter,
  HostListener,
  Input,
  OnDestroy,
  Output
} from '@angular/core';
import {DragService} from "./drag.service";
import {getPos} from "./util";
import {DragDropService} from "./drag-drop.service";

@Directive({
  selector: '[appDrag]',
  providers: [
    DragService
  ]
})
export class DragDirective implements AfterViewInit, OnDestroy {
  // 按住N毫秒触发
  @Input() tapDuration = 300;
  @Input() dragData: any;
  @Input() wrapStyle: string;
  @Input() wrapClass: string;
  @Input('appDrag') dragKey: string;
  @Output() onDragStart = new EventEmitter();
  constructor(
    private el: ElementRef,
    private dragService: DragService,
  ) {

  }

  ngAfterViewInit() {
    this.dragService.setDragElement(this.el, this);
    this.dragService.setControl();
  }

  ngOnDestroy() {

  }

}
