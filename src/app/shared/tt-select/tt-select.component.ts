import {
  ChangeDetectionStrategy, ChangeDetectorRef,
  Component,
  ElementRef,
  EventEmitter,
  forwardRef, HostBinding,
  Input,
  OnDestroy,
  OnInit,
  Output,
  TemplateRef,
  ViewChild
} from '@angular/core';
import {TtSelectOption} from "./interface";
import {
  CdkConnectedOverlay,
  CdkOverlayOrigin,
  ConnectedPosition,
  Overlay,
  OverlayConfig, OverlayContainer,
  OverlayRef
} from "@angular/cdk/overlay";
import {NG_VALUE_ACCESSOR} from "@angular/forms";
import {distinctUntilChanged} from "rxjs/operators";
import {TemplatePortalDirective} from "@angular/cdk/portal";
import {Subscription} from "rxjs";
import {InputBoolean} from "ng-zorro-antd";
import {AppOverlay} from "../../AppOverlay";
import {DeviceService} from "../../core/services/device.service";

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
  changeDetection: ChangeDetectionStrategy.OnPush,
  selector: 'tt-select',
  templateUrl: './tt-select.component.html',
  styleUrls: ['./tt-select.component.less'],
  providers: [
    {
      provide: NG_VALUE_ACCESSOR,
      useExisting: forwardRef(() => TtSelectComponent),
      multi: true
    }
  ]
})
export class TtSelectComponent implements OnInit, OnDestroy {

  private overlayVisible = false;
  isClickMenu = false;
  onInput = false;
  inputValue = '';
  checkedOptions: TtSelectOption[] = [];
  overlayRef: OverlayRef;
  subs: Subscription[] = [];
  inputWidth = 0;
  optionValue = '';
  @Input() compareWith: (a: any, b: any) => boolean = (a, b) => a === b;
  @Input() @InputBoolean() isSingle: boolean;
  @Input() @InputBoolean() disabled: boolean;
  @Input() @InputBoolean() disabledCustomInput: boolean;
  @Input() options: TtSelectOption[] = [];
  @Input() optionTemplate: TemplateRef<any>;
  @Input() contentTemplate: TemplateRef<any>;
  @Input() width: string = '100%';
  @Input() columnStyles: { [k: string]: any };
  @Input() maxCount = Infinity;
  @Input() noBorder: boolean = false;
  @Input() showClear: boolean = true;
  @Input() values: any[] = [];
  @Input() allowChecked: (option: TtSelectOption, level: number) => boolean = o => true;
  @Input() searchFilterString: (values: TtSelectOption) => string = (opt) => opt.label;
  @Input() matchProperties: string[];
  @Input() placeHolder: string = '请选择';
  @Input() set open (v) {
    if (this.overlayVisible === v) {
      return;
    }
    this.overlayVisible = v;
    if (v) {
      this.attachOverlay();
    } else {
      this.detachOverlay();
    }
  }
  get open() {
    return this.overlayVisible;
  }
  @Output() openChange = new EventEmitter<boolean>();

  @ViewChild('trigger') trigger: CdkOverlayOrigin;
  @ViewChild('overlayGlobalTemplate') templateGlobalPortals: TemplatePortalDirective;
  @ViewChild('inputEl', {static: false}) inputElement: ElementRef;
  @ViewChild(CdkConnectedOverlay, {static: false}) overlayEl: CdkConnectedOverlay;
  @HostBinding('class.is-mobile') get isMobile () {
    return this.deviceService.isMobile
  }
  constructor(
    private deviceService: DeviceService,
    private overlay: AppOverlay,
    private overlayContainer: OverlayContainer,
    private cdr: ChangeDetectorRef
  ) { }
  onChange = (value: any | any[]) => {}
  onTouched = () => {}

  writeValue(value: any | any[]): void {
    if (this.isSingle && value !== null && value !== undefined) {
      value = [value];
    }
    if (Array.isArray(value) && value?.length > this.maxCount) {
      value = value.slice(0, this.maxCount);
    }
    this.values = value || [];
    if (this.values.length && !this.options?.length) {
      setTimeout(() => {
        this.updateValueInfo();
        this.cdr.detectChanges();
      })
      return;
    }
    this.updateValueInfo();
    this.cdr.detectChanges();
  }

  registerOnChange(fn: (value: any[]) => void): void {
    this.onChange = fn;
  }

  registerOnTouched(fn: () => void): void {
    this.onTouched = fn;
  }

  updateValueInfo() {
    if (!this.values?.length) {
      this.checkedOptions = [];
      return
    }
    this.checkedOptions = this.values.map(i =>
      this.options.find(ii => this.compareWith(ii.value, i)) || {label: i, value: i})
  }

  ngOnInit(): void {
  }

  ngOnDestroy() {
    this.subs.forEach(i => i.unsubscribe());
    if (this.overlayRef?.hasAttached()) {
      this.overlayRef.detach()
    }
  }

  checkedChange(ev: TtSelectOption[]) {
    this.checkedOptions = ev;
    this.values = ev.map(i => i.value);
    this.onInput = false;
    this.inputValue = "";
    this.onChange(this.isSingle ? this.values?.[0] : this.values);
    this.onTouched();
    this.cdr.detectChanges();
    if (this.values.length >= (this.isSingle ? 1 : this.maxCount)) {
      this.close()
      this.inputElement.nativeElement.blur();
    } else {
      this.overlayRef.updatePosition();
    }
  }

  blurHandler() {
    this.onInput = false;
    setTimeout(() => {
      if (!this.isMobile && !this.isClickMenu && this.open) {
        this.close()
      }
    }, 300)
  }
  focusHandler(ev) {
    ev.stopPropagation();
    if (this.disabled) {
      return;
    }
    this.onInput = true;
    this.openMenu()
  }

  clickHandler(ev) {
    ev.stopPropagation();
    if (this.disabled) {
      return;
    }
    if (!this.isMobile)
      this.inputElement.nativeElement.focus();
    this.openMenu()
  }

  openMenu() {
    if (!this.open) {
      this.open = true;
      this.openChange.emit(true);
    }
  }

  clickMenu(ev) {
    ev.stopPropagation();
    this.isClickMenu = true;
  }

  clearValue(ev) {
    ev.stopPropagation();
    if (this.disabled) {
      return;
    }
    this.values = [];
    this.checkedOptions = [];
    this.inputValue = '';
    this.onChange(this.isSingle ? this.values?.[0] : this.values);
    this.onTouched();
    this.cdr.detectChanges();
  }

  inputChange() {}

  clickBackClose() {
    if (this.open) {
      this.close()
    }
  }

  close() {
    this.inputValue = '';
    this.open = false;
    this.isClickMenu = false;
    this.openChange.emit(false)
    this.cdr.detectChanges()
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
    this.inputWidth = this.trigger.elementRef.nativeElement.offsetWidth + 40;
    this.overlayRef = this.overlay.create(config);
    const backdropSub = this.overlayRef.backdropClick().subscribe(v => {
      this.inputElement.nativeElement.blur();
      this.clickBackClose();
    });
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

  removeVal(ev, item: TtSelectOption) {
    ev.stopPropagation();
    if (this.disabled) {
      return;
    }
    const idx = this.values.findIndex(i => this.compareWith(i, item.value))
    this.values.splice(idx, 1)
    this.values = [...this.values];
    this.updateValueInfo();
    this.onChange(this.isSingle ? this.values?.[0] : this.values);
    this.cdr.detectChanges();
  }

}
