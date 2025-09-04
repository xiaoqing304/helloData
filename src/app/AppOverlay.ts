import {
  Overlay, OverlayConfig,
  OverlayContainer,
  OverlayKeyboardDispatcher,
  OverlayPositionBuilder, OverlayRef, PositionStrategy,
  ScrollStrategyOptions,
} from "@angular/cdk/overlay";
import {ComponentFactoryResolver, Inject, Injectable, Injector, NgZone} from "@angular/core";
import {DOCUMENT, Location} from "@angular/common";
import {Directionality} from "@angular/cdk/bidi";
import {DeviceService} from "./core/services/device.service";

@Injectable({
  providedIn: 'root',
})
export class AppOverlay extends Overlay {

  static panelClassName = 'app-overlay-pane';
  constructor(
    public scrollStrategies: ScrollStrategyOptions,
    private app_overlayContainer: OverlayContainer,
    private app_componentFactoryResolver: ComponentFactoryResolver,
    private app_positionBuilder: OverlayPositionBuilder,
    private app_keyboardDispatcher: OverlayKeyboardDispatcher,
    private app_injector: Injector,
    private app_ngZone: NgZone,
    @Inject(DOCUMENT) private app_document: any,
    private app_directionality: Directionality,
    private app_location: Location,
    private deviceService: DeviceService
  ) {
    super(
      scrollStrategies,
      app_overlayContainer,
      app_componentFactoryResolver,
      app_positionBuilder,
      app_keyboardDispatcher,
      app_injector,
      app_ngZone,
      app_document,
      app_directionality,
      app_location,
    );
    deviceService.viewChange$.subscribe(v => {
      console.log('[ViewChange]-----', v)
      this.originStrategy.forEach((_, ref) => {
        if (ref.hasAttached()) {
          this.checkChangeStrategy(ref)
        } else if (!ref.overlayElement) {
          this.originStrategy.delete(ref);
        }
      })
    })
  }

  private originStrategy: Map<OverlayRef, PositionStrategy> = new Map()

  create(config?: OverlayConfig): OverlayRef {
    config.panelClass = !config.panelClass ? AppOverlay.panelClassName :
      Array.isArray(config.panelClass) ? [...config.panelClass, AppOverlay.panelClassName] : [config.panelClass, AppOverlay.panelClassName];
    const ref = super.create(config);
    this.originStrategy.set(ref, config?.positionStrategy)
    ref.attachments().subscribe(() => this.checkChangeStrategy(ref))
    return ref;
  }


  checkChangeStrategy(ref: OverlayRef) {
    // @ts-ignore
    const curSt = ref._positionStrategy;
    if (this.deviceService.isMobile && curSt === this.originStrategy.get(ref)) {
      ref.updatePositionStrategy(this.positionStrategy())
      ref.updatePosition()
    } else if (!this.deviceService.isMobile && curSt !== this.originStrategy.get(ref)) {
      ref.updatePositionStrategy(this.originStrategy.get(ref))
      ref.updatePosition()
    }
  }

  positionStrategy() {
    return this.position().global()
      .width('100%')
      .left('0px')
      .bottom('0px')
  }
}
