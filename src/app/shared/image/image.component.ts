import {Component, Input, OnDestroy, OnInit, ViewChild} from '@angular/core';
import {
  CdkOverlayOrigin,
  ConnectedPosition,
  Overlay,
  OverlayConfig,
  OverlayContainer,
  OverlayRef
} from "@angular/cdk/overlay";
import {TemplatePortalDirective} from "@angular/cdk/portal";
import {Subscription} from "rxjs";
import {fixImgUrl} from "../utils/dictionary";
const defaultPosition: ConnectedPosition[] = [
  {
    originX: 'start',
    originY: 'bottom',
    overlayX: 'start',
    overlayY: 'top'
  },
  {
    originX: 'start',
    originY: 'top',
    overlayX: 'start',
    overlayY: 'bottom'
  },
  {
    originX: 'end',
    originY: 'top',
    overlayX: 'end',
    overlayY: 'bottom'
  },
  {
    originX: 'end',
    originY: 'bottom',
    overlayX: 'end',
    overlayY: 'top'
  }
]

@Component({
  selector: 'app-image',
  templateUrl: './image.component.html',
  styleUrls: ['./image.component.less']
})
export class ImageComponent implements OnInit, OnDestroy {

  url: string;
  private overlayRef: OverlayRef;
  private originUrl: string;
  private backdropSub: Subscription;
  @Input() set src(v: string) {
    this.originUrl = v;
    this.url = fixImgUrl(v)
  }
  @Input() width: string;
  @Input() height: string;

  @ViewChild('trigger') trigger: CdkOverlayOrigin;
  @ViewChild('overlayGlobalTemplate') templateGlobalPortals: TemplatePortalDirective;
  constructor(
    private overlay: Overlay,
  ) { }

  ngOnInit(): void {
  }
  ngOnDestroy() {
    this.detachOverlay()
    this.backdropSub?.unsubscribe();
  }


  show() {
    this.attachOverlay();
  }
  hide() {
    this.detachOverlay();
  }

  createOverlay() {
    const strategy = this.overlay.position()
      .flexibleConnectedTo(this.trigger.elementRef)
      .withPositions(defaultPosition);
    const config = new OverlayConfig({
      positionStrategy: strategy,
      hasBackdrop: true,
      backdropClass: 'tt-mask'
    });
    this.overlayRef = this.overlay.create(config);
    this.backdropSub = this.overlayRef.backdropClick().subscribe(v => {
      this.hide()
    });
  }

  attachOverlay() {
    if (!this.overlayRef) {
      this.createOverlay();
    }
    this.overlayRef.attach(this.templateGlobalPortals)
  }

  detachOverlay() {
    if (!this.overlayRef) {
      return;
    }
    this.overlayRef.detach()
  }
}
