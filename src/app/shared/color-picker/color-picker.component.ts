import {
  ChangeDetectionStrategy,
  ChangeDetectorRef,
  Component,
  EventEmitter,
  forwardRef,
  Input,
  OnDestroy,
  OnInit,
  Output,
  ViewChild
} from '@angular/core';
import {
  CdkConnectedOverlay,
  CdkOverlayOrigin,
  ConnectedPosition,
  Overlay,
  OverlayConfig,
  OverlayRef
} from "@angular/cdk/overlay";
import {TemplatePortalDirective} from "@angular/cdk/portal";
import {Subscription} from "rxjs";
import {getCateColors} from "../utils/color";
import {ControlValueAccessor, NG_VALUE_ACCESSOR} from "@angular/forms";
import {InputBoolean} from "ng-zorro-antd";

const defaultPosition: ConnectedPosition[] = [
  {
    originX: 'end',
    originY: 'top',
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
  changeDetection: ChangeDetectionStrategy.OnPush,
  selector: 'app-color-picker',
  templateUrl: './color-picker.component.html',
  styleUrls: ['./color-picker.component.less'],
  providers: [
    {
      provide: NG_VALUE_ACCESSOR,
      useExisting: forwardRef(() => ColorPickerComponent),
      multi: true
    }
  ]
})
export class ColorPickerComponent implements OnInit, OnDestroy, ControlValueAccessor {

  value: string;
  overlayRef: OverlayRef;
  presetColors = getCateColors();
  private originValue: string;
  private subs: Subscription[] = [];
  @Input() open: boolean;
  @Input() @InputBoolean() disabled: boolean;

  @Output() openChange = new EventEmitter<boolean>();
  @ViewChild('trigger') trigger: CdkOverlayOrigin;
  @ViewChild('overlayGlobalTemplate') templateGlobalPortals: TemplatePortalDirective;
  @ViewChild(CdkConnectedOverlay, {static: false}) overlayEl: CdkConnectedOverlay;
  constructor(
    private overlay: Overlay,
    private cdr: ChangeDetectorRef
  ) { }

  onChange = (value: string) => {}
  onTouched = () => {}

  writeValue(value: string): void {
    this.value = value;
    this.originValue = value;
    this.cdr.detectChanges();
  }

  registerOnChange(fn: (value: string) => void): void {
    this.onChange = fn;
  }

  registerOnTouched(fn: () => void): void {
    this.onTouched = fn;
  }

  setDisabledState(isDisabled: boolean) {
    this.disabled = isDisabled;
    this.cdr.detectChanges();
  }

  ngOnInit(): void {
  }
  ngOnDestroy() {
    while (this.subs.length) {
      this.subs.pop().unsubscribe();
    }
    document.removeEventListener('keydown', this.onEnter)
  }

  show() {
    if (this.disabled) {
      return;
    }
    this.open = true;
    this.attachOverlay();
    this.openChange.emit(true);
  }

  hide() {
    this.open = false;
    this.detachOverlay();
    this.openChange.emit(false);
  }
  private onEnter = (ev: KeyboardEvent) => {
    if (ev.key === 'Enter' && this.open) {
      this.valueChange();
    }
  }
  private valueChange() {
    this.hide();
    if (this.originValue !== this.value) {
      this.onChange(this.value);
    }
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
    const backdropSub = this.overlayRef.backdropClick().subscribe(v => this.valueChange());
    document.addEventListener('keydown', this.onEnter)
    this.subs.push(backdropSub);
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
