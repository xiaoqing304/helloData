import {AfterViewInit, Directive, ElementRef, Optional} from '@angular/core';
import {DragService} from "./drag.service";

@Directive({
  selector: '[appDragController]'
})
export class DragControllerDirective implements AfterViewInit {

  constructor(
    private el: ElementRef,
    @Optional() private dragService: DragService
  ) { }

  ngAfterViewInit() {
    this.dragService?.setControl(this.el);
  }
}
