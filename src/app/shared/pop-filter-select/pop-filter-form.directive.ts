import {
  AfterViewInit,
  Directive,
  ElementRef,
  EventEmitter,
  Input,
  OnChanges,
  OnDestroy,
  Output,
  SimpleChanges
} from '@angular/core';
import {FormGroup} from "@angular/forms";
import {ConnectedPosition, Overlay, OverlayConfig, OverlayRef} from "@angular/cdk/overlay";
import {fromEvent, Subscription} from "rxjs";
import {ComponentPortal} from "@angular/cdk/portal";
import {PopFilterSelectComponent} from "./pop-filter-select.component";
import {Filter, FilterMode} from "../../interface/base";
import {InputBoolean} from "ng-zorro-antd";
import {AppOverlay} from "../../AppOverlay";

@Directive({
  selector: '[appPopFilterForm]'
})
export class PopFilterFormDirective implements AfterViewInit, OnDestroy {

  @Input('appPopFilterForm') filter?: FormGroup | Filter;
  @Input() @InputBoolean() disableChangeFilter: boolean;
  @Input() position: ConnectedPosition[];
  @Input() filterEvents: string[];
  @Input() filterMode: FilterMode
  @Input() set visible(v: boolean) {
    if (v != this.show) {
      !v ? this.attachOverlay() : this.detachOverlay();
    }
    this.show = v;
  };
  get visible() {
    return this.show;
  }

  @Output() visibleChange = new EventEmitter<boolean>()
  @Output() valueChange = new EventEmitter<Filter>()
  private overlayRef: OverlayRef;
  private subs: Subscription[] = [];
  private changeSub: Subscription;
  private show: boolean;
  constructor(
    private elementRef: ElementRef,
    private overlay: AppOverlay
  ) { }

  ngAfterViewInit() {
    this.subs.push(fromEvent(this.elementRef.nativeElement, 'click').subscribe(v => this.showPop()))
  }

  ngOnDestroy() {
    while (this.subs.length) this.subs.pop().unsubscribe();
  }

  createOverlay() {
    const strategy = this.overlay.position()
      .flexibleConnectedTo(this.elementRef)
      .withPositions(defaultPosition);
    const config = new OverlayConfig({
      positionStrategy: strategy,
      hasBackdrop: true,
      backdropClass: 'tt-mask'
    });
    this.overlayRef = this.overlay.create(config);
    const backdropSub = this.overlayRef.backdropClick().subscribe(v => {
      this.show = false;
      this.detachOverlay();
    });
    this.subs.push(backdropSub);
  }

  attachOverlay() {
    if (this.disableChangeFilter) {
      return;
    }
    if (!this.overlayRef) {
      this.createOverlay();
    }
    const portal = new ComponentPortal(PopFilterSelectComponent);
    const componentRef = this.overlayRef.attach(portal)
    componentRef.instance.filter = this.filter;
    componentRef.instance.filterEvents = this.filterEvents;
    componentRef.instance.filterMode = this.filterMode;
    this.changeSub = componentRef.instance.onChange.asObservable().subscribe(v => {
      if (v.cancel) {
        this.hidePop();
      } else if (v.valid) {
        this.valueChange.emit(v.data)
        this.hidePop();
      }
    })
  }

  private hidePop() {
    this.show = false;
    this.detachOverlay();
    this.visibleChange.emit(false);
  }
  private showPop() {
    this.show = true;
    this.attachOverlay();
    this.visibleChange.emit(true);
  }

  detachOverlay() {
    if (!this.overlayRef) {
      return;
    }
    this.changeSub?.unsubscribe();
    this.overlayRef.detach()
  }
}

const defaultPosition: ConnectedPosition[] = [
  {
    originX: 'end',
    originY: 'center',
    overlayX: 'start',
    overlayY: 'center',
    panelClass: 'e-picker-center-plane'
  },
  {
    originX: 'end',
    originY: 'center',
    overlayX: 'start',
    overlayY: 'top',
    panelClass: 'e-picker-top-plane',
  },
  {
    originX: 'end',
    originY: 'center',
    overlayX: 'start',
    overlayY: 'bottom',
    panelClass: 'e-picker-bottom-plane'
  },
]
