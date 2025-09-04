import {
  AfterViewInit, ChangeDetectorRef,
  Directive,
  ElementRef,
  EventEmitter,
  HostBinding, Input,
  NgZone,
  OnDestroy,
  Output
} from '@angular/core';
import {getPos} from "./util";

@Directive({
  selector: '[appCustomClick]'
})
export class CustomClickDirective implements AfterViewInit, OnDestroy {

  private timer: any;
  private startPos: {x: number, y: number};
  @Input() clickOptions: AddEventListenerOptions | boolean = false;
  @Output('appCustomClick') onClick = new EventEmitter<MouseEvent>()
  constructor(
    private el: ElementRef<HTMLElement>,
    private ngZone: NgZone
  ) { }

  ngAfterViewInit() {
    this.ngZone.runOutsideAngular(() => {
      this.el.nativeElement.addEventListener('touchstart', this.onDown, this.clickOptions);
      this.el.nativeElement.addEventListener('mousedown', this.onDown, this.clickOptions);
    });
    this.el.nativeElement.addEventListener('touchend', this.onUp, this.clickOptions);
    this.el.nativeElement.addEventListener('mouseup', this.onUp, this.clickOptions);
  }

  ngOnDestroy() {
    this.el.nativeElement.removeEventListener('touchstart', this.onDown);
    this.el.nativeElement.removeEventListener('mousedown', this.onDown);
    this.el.nativeElement.removeEventListener('touchend', this.onUp);
    this.el.nativeElement.removeEventListener('mouseup', this.onUp);
  }

  onDown = (ev) => {
    this.timer = Date.now();
    this.startPos = getPos(ev)
  }

  onUp = (ev) => {
    const {x, y} = getPos(ev);
    if (
      Date.now() - this.timer < 300 &&
      Math.abs(x - this.startPos.x) < 5 &&
      Math.abs(y - this.startPos.y) < 5
    ) {
      this.onClick.emit(ev);
    }
  }
}
