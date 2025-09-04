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
import {TTOption} from "./interface";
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
  selector: 'tt-cascader',
  templateUrl: './tt-cascader.component.html',
  styleUrls: ['./tt-cascader.component.less'],
  providers: [
    {
      provide: NG_VALUE_ACCESSOR,
      useExisting: forwardRef(() => TtCascaderComponent),
      multi: true
    }
  ]
})
export class TtCascaderComponent<T> implements OnInit, OnDestroy {

  private opts: TTOption[] = [];
  private overlayVisible = false;

  openFirst = true;
  isClickMenu = false;
  onInput = false;
  inputValue = '';
  valueText = '';
  checkedOptions: TTOption[] | TTOption[][] = [];
  overlayRef: OverlayRef;
  subs: Subscription[] = [];
  inputWidth = 0;

  @Input() @InputBoolean() disabled: boolean = false;
  @Input() @InputBoolean() multiple: boolean = false;
  @Input() maxCount: number = Infinity;
  @Input() compareWith: (a: any, b: any) => boolean = (a, b) => a === b;
  @Input() set options(v: TTOption[]) {
    this.opts = v;
    if (this.multiple && this.values?.length) {
      this.checkedOptions = this.findOptions(this.values as T[][] || [])
    } else if (!this.multiple && this.values?.length) {
      this.updateText(this.values as T[]);
    }
    this.cdr.detectChanges();
  } get options() {
    return this.opts;
  };
  @Input() optionTemplate: TemplateRef<any>;
  @Input() searchOptionTemplate: TemplateRef<any>;
  @Input() contentTemplate: TemplateRef<any>;
  @Input() width: string = '200px';
  @Input() columnStyles: { [k: string]: any }[] = [{width: '160px', height: '280px'}, {width: '260px', height: '280px'}];
  @Input() searchColumnStyles: {[k: string]: any};
  @Input() noBorder: boolean = false;
  @Input() showClear: boolean = true;
  @Input() values: T[] | T[][] = [];
  @Input() overlayZIndex = '999';
  @Input() allowChecked: (option: TTOption, level: number) => boolean = o => true;
  @Input() searchFilterString: (values: TTOption[]) => string = (opts) => opts.map(i => i.label).join(' ');
  @Input() matchProperties: string[];
  @Input() placeHolder: string = '请选择';
  @Input() set open (v) {
    if (this.overlayVisible === v) {
      return;
    }
    this.overlayVisible = v;
    this.openChange.emit(v);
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
  onChange = (value: T[] | T[][]) => {}
  onTouched = () => {}

  writeValue(value: T[] | T[][]): void {
    this.values = value;
    if (this.multiple) {
      this.checkedOptions = this.findOptions(value as T[][] || [])
    } else {
      this.updateText(value as T[]);
    }
    this.cdr.detectChanges();
  }

  registerOnChange(fn: (value: T[] | T[][]) => void): void {
    this.onChange = fn;
  }

  registerOnTouched(fn: () => void): void {
    this.onTouched = fn;
  }

  ngOnInit(): void {
    window.addEventListener('keydown', this.keyDownEvent)
  }

  ngOnDestroy() {
    window.removeEventListener('keydown', this.keyDownEvent)
    this.subs.forEach(i => i.unsubscribe());
    if (this.overlayRef?.hasAttached()) {
      this.overlayRef.detach()
    }
  }

  keyDownEvent = (ev) => {
    if (!this.open) {
      return;
    }
    switch (ev.key) {
      case 'Escape':
        this.close();
        return;
      case 'Backspace':
        if (this.multiple && this.values.length && !this.inputValue) {
          this.removeVal(ev, this.values.length - 1)
        }
      default:
        if (
          (ev.key?.length === 1 || ev.key === 'Backspace') &&
          !ev.ctrlKey && !ev.shiftKey
        ) {
          this.inputElement?.nativeElement?.focus()
        }
    }
  }

  checkedChange(ev: TTOption[] | TTOption[][]) {
    this.checkedOptions = ev;
    if (this.multiple) {
      const values = ev as TTOption[][];
      this.values = values.map(i => i.map(ii => ii.value));
      if (this.values.length >= this.maxCount) {
        this.close();
      } else {
        setTimeout(() => {
          this.overlayRef.updatePosition()
        })
      }
    } else {
      this.open = false;
      this.inputValue = '';
      const values = ev as TTOption[];
      this.valueText = this.searchFilterString(values);
      this.values = values.map(i => i.value);
      this.inputElement.nativeElement.blur();
    }
    this.onInput = false;
    this.onTouched();
    this.onChange(this.values);
    this.cdr.detectChanges();
  }

  getValueText(options: TTOption[]) {
    return options.map(i => i.label).join(' ')
  }

  removeVal(ev, i: number) {
    ev.stopPropagation();
    this.checkedOptions.splice(i, 1);
    this.values.splice(i, 1);
    this.onChange(this.values);
    this.onTouched();
  }

  blurHandler() {
    this.onInput = false;
    setTimeout(() => {
      if (!this.isClickMenu && this.open) {
        this.open = false;
        this.inputValue = '';
        this.isClickMenu = false;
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
    if (!this.isMobile) {
      this.inputElement.nativeElement.focus();
    }
    this.openMenu()
  }

  openMenu() {
    if (!this.open) {
      this.open = true;
      // if (this.openFirst) {
      //   setTimeout(() => this.openFirst = false);
      // }
    }
  }

  clickMenu(ev) {
    ev.stopPropagation();
    this.isClickMenu = true;
  }

  clearValue(ev) {
    ev.stopPropagation();
    this.values = [];
    this.inputValue = '';
    this.valueText = '';
    this.checkedOptions = [];
    this.onChange(this.values);
    this.onTouched();
    this.cdr.detectChanges();
  }

  inputChange() {}

  close() {
    if (this.open) {
      this.open = false;
      this.isClickMenu = false;
      this.inputValue = ''
      this.cdr.detectChanges()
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
    this.inputWidth = this.trigger.elementRef.nativeElement.offsetWidth;
    this.overlayRef = this.overlay.create(config);
    const backdropSub = this.overlayRef.backdropClick().subscribe(v => {
      this.inputElement.nativeElement.blur();
      this.close();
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

  getOptVal(opts: TTOption[]) {
    return opts.map(i => i.value);
  }

  findOptions(valueGroup: T[][]): TTOption[][] {
    return valueGroup.map(i => {
      const valueGroupItem = [...i];
      const res = [];
      let options = this.options;
      let cur = valueGroupItem.shift();
      while (cur) {
        const data = options.find(opt => this.compareWith(opt.value, cur));
        if (data) {
          res.push(data);
          cur = valueGroupItem.shift();
          options = data.children || [];
        } else {
          break;
        }
      }
      return res;
    })
  }

  updateText(value: T[]) {
    if (value?.length) {
      const op = this.findOptions([value])
      this.checkedOptions = op[0];
      this.valueText = this.searchFilterString(op[0] || [])
    }
  }
}
