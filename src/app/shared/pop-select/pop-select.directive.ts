import {
  ChangeDetectorRef,
  Directive,
  ElementRef,
  EventEmitter,
  forwardRef,
  Input,
  OnChanges,
  Output,
  SimpleChanges,
  TemplateRef
} from '@angular/core';
import {InputBoolean} from "ng-zorro-antd";
import {TTOption} from "../tt-cascader/interface";
import {ConnectedPosition, Overlay, OverlayConfig, OverlayRef} from "@angular/cdk/overlay";
import {fromEvent, Subscription} from "rxjs";
import {ComponentPortal} from "@angular/cdk/portal";
import {PopSelectComponent} from "./pop-select.component";
import {ControlValueAccessor, NG_VALUE_ACCESSOR} from "@angular/forms";
import {AppOverlay} from "../../AppOverlay";

@Directive({
  selector: '[appPopSelect]',
  providers: [
    {
      provide: NG_VALUE_ACCESSOR,
      useExisting: forwardRef(() => PopSelectDirective),
      multi: true
    }
  ]
})
export class PopSelectDirective implements OnChanges, ControlValueAccessor {

  private values = []
  @Input('appPopSelect') value?: any | any[];
  @Input() @InputBoolean() allowRepeat: boolean;
  @Input() @InputBoolean() multiple: boolean;
  @Input() @InputBoolean() disabled: boolean;
  @Input() @InputBoolean() disabledVisibleStyle: boolean;
  @Input() @InputBoolean() loading: boolean;
  @Input() @InputBoolean() showHoverExtends: boolean;
  @Input() @InputBoolean() hideRefresh: boolean;
  @Input() @InputBoolean() showSelectedHoverExtends: boolean;
  @Input() maxCount: number = Infinity;
  @Input() placeholder: string = '搜索';
  @Input() options: TTOption[] = [];
  @Input() columnStyles: Record<string, any> = {width: '300px', height: '300px'};
  @Input() hoverExtendWrapStyles: Record<string, any>;
  @Input() matchProperties: string[];
  @Input() searchOptionTemplate: TemplateRef<any>;
  @Input() optionTemplate: TemplateRef<any>;
  @Input() hoverDelay: number;
  @Input() evExRef: TemplateRef<any>;
  @Input() headerRef: TemplateRef<any>;
  @Input() position: ConnectedPosition[];
  @Input() allowChecked: (a: any) => boolean = () => true;
  @Input() compareWith: (a: any, b: any) => boolean = (a, b) => a === b;
  @Input() set visible(v: boolean) {
    if (!!v !== !!this.show) {
      v ? this.attachOverlay() : this.detachOverlay();
    }
    this.show = !!v;
  };
  get visible() {
    return this.show;
  }

  @Output() change = new EventEmitter<any>()
  @Output() visibleChange = new EventEmitter<boolean>()
  @Output() itemHoverChange = new EventEmitter<any>()
  @Output() onClickRefresh = new EventEmitter<any>()
  private overlayRef: OverlayRef;
  private subs: Subscription[] = [];
  private evSubs: Subscription[] = [];
  private show: boolean = false;
  private componentInstance: PopSelectComponent;
  constructor(
    private elementRef: ElementRef,
    private overlay: AppOverlay
  ) { }

  ngAfterViewInit() {
    this.subs.push(fromEvent(this.elementRef.nativeElement, 'click').subscribe(v => this.showPop()))
  }

  ngOnChanges(changes: SimpleChanges) {
    if (changes.hasOwnProperty('value')) {
      this.fixValues();
    }
    if (this.componentInstance) {
      this.setInstanceProps();
    }
  }

  ngOnDestroy() {
    while (this.subs.length) this.subs.pop().unsubscribe();
  }

  onChange = (value: any | any[]) => {}
  onTouched = () => {}

  writeValue(value: any | any[]): void {
    this.value = value;
    this.fixValues();
    this.setValue()
  }

  registerOnChange(fn: (value: any | any[]) => void): void {
    this.onChange = fn;
  }

  registerOnTouched(fn: () => void): void {
    this.onTouched = fn;
  }

  setDisabledState(isDisabled: boolean) {
    this.disabled = isDisabled;
    if (this.componentInstance) {
      this.componentInstance.disabled = isDisabled;
    }
  }

  setInstanceProps(changes?: SimpleChanges) {
    const propsKey = [
      'allowRepeat',
      'placeholder',
      'multiple',
      'disabled',
      'loading',
      'showHoverExtends',
      'maxCount',
      'options',
      'allowChecked',
      'compareWith',
      'columnStyles',
      'matchProperties',
      'searchOptionTemplate',
      'optionTemplate',
      'evExRef',
      'headerRef',
      'hoverDelay',
      'showSelectedHoverExtends',
      'hoverExtendWrapStyles',
      'hideRefresh'
      ];
    propsKey.forEach(k => {
      if (changes && !changes.hasOwnProperty(k) || this[k] === undefined) {
        return;
      }
      this.componentInstance[k] = this[k]
    })
    this.setValue();
  }

  fixValues() {
    if (this.multiple) {
      this.values = Array.isArray(this.value) ? this.value.map(i => [i]) : [];
    } else {
      this.values = this.value !== null && this.value !== undefined ? [this.value] : []
    }
  }

  setValue() {
    if (!this.componentInstance) {
      return
    }
    console.log(this.values);
    this.componentInstance.value = this.values;
  }

  createOverlay() {
    const strategy = this.overlay.position()
      .flexibleConnectedTo(this.elementRef)
      .withPositions(this.position || defaultPosition);
    const config = new OverlayConfig({
      positionStrategy: strategy,
      hasBackdrop: true,
      backdropClass: 'tt-mask'
    });
    this.overlayRef = this.overlay.create(config);
    const backdropSub = this.overlayRef.backdropClick().subscribe(v => this.hidePop());
    this.subs.push(backdropSub);
  }

  attachOverlay() {
    if (this.disabled) return;
    if (!this.overlayRef) {
      this.createOverlay();
    }
    const portal = new ComponentPortal(PopSelectComponent);
    const componentRef = this.overlayRef.attach(portal)
    this.componentInstance = componentRef.instance;
    this.setInstanceProps();
    this.evSubs.push(
      componentRef.instance.onChange.asObservable().subscribe(v => {
        this.value = !this.multiple ? v.map(i => i.value)[0] : v.flat().map(i => i.value);
        this.fixValues();
        this.onChange(this.value);
        this.change.emit(this.value);
      }),
      componentRef.instance.itemHoverChange.asObservable().subscribe(v => this.itemHoverChange.emit(v)),
      componentRef.instance.onClickRefresh.asObservable().subscribe(v => this.onClickRefresh.emit(v)),
    )
    this.toggleTipClass()
  }

  private hidePop() {
    if (this.disabled) return;
    this.show = false;
    this.detachOverlay();
    this.visibleChange.emit(false);
  }
  private showPop() {
    if (this.disabled) return;
    this.show = true;
    this.attachOverlay();
    this.visibleChange.emit(true);
  }

  detachOverlay() {
    if (this.disabled) return;
    if (!this.overlayRef) {
      return;
    }
    while (this.evSubs.length) this.evSubs.pop().unsubscribe();
    this.componentInstance = null;
    this.overlayRef.detach()
    this.toggleTipClass()
  }

  toggleTipClass() {
    if (this.disabledVisibleStyle) return;
    (this.elementRef.nativeElement as HTMLElement)?.classList?.toggle('pop-select-show');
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
