import {
  Component,
  ElementRef,
  EventEmitter,
  forwardRef,
  HostBinding,
  Input,
  OnDestroy,
  OnInit,
  Output,
  ViewChild
} from '@angular/core';
import {NG_VALUE_ACCESSOR} from "@angular/forms";
import {TimeOverride} from "../../interface/cohort";
import {Overlay, OverlayConfig, OverlayRef} from "@angular/cdk/overlay";
import {getButtonList, defaultPosition, isEqualTimeOverride} from "./common";
import {Subscription} from "rxjs";
import {TemplatePortalDirective} from "@angular/cdk/portal";
import * as moment from "moment";
import {TtI18nBase} from "../i18n/tt-i18n.base";
import {I18nService} from "../../core/services/i18n.service";
import {InputBoolean} from "ng-zorro-antd";
import { DeviceService } from 'src/app/core/services/device.service';
import {AppOverlay} from "../../AppOverlay";

@Component({
  selector: 'app-time-override-picker',
  templateUrl: './time-override-picker.component.html',
  styleUrls: ['./time-override-picker.component.less'],
  providers: [
    {
      provide: NG_VALUE_ACCESSOR,
      useExisting: forwardRef(() => TimeOverridePickerComponent),
      multi: true
    }
  ]
})
export class TimeOverridePickerComponent extends TtI18nBase implements OnInit, OnDestroy {

  value: TimeOverride;
  overlayRef: OverlayRef;
  valueText: string;
  subs: Subscription[] = [];
  placeholder: string = '选择时间';
  open: boolean;
  @Input() @InputBoolean() disabled: boolean;
  @Output() openChange = new EventEmitter<boolean>()
  @ViewChild('overlayGlobalTemplate') templateGlobalPortals: TemplatePortalDirective;
  @ViewChild('elRef', {static: false}) elRef: ElementRef
  @HostBinding('class.is_mobile') get isMobile () {
    return this.deviceService.isMobile;
  }
  constructor(
    private deviceService:DeviceService,
    private overlay: AppOverlay,
    protected i18nService: I18nService
  ) {
    super(i18nService)
  }

  onChange = (value: TimeOverride) => {}
  onTouched = () => {}

  writeValue(value: TimeOverride): void {
    this.value = value;
    this.createValueText();
  }

  registerOnChange(fn: (value: TimeOverride) => void): void {
    this.onChange = fn;
  }

  registerOnTouched(fn: () => void): void {
    this.onTouched = fn;
  }
  ngOnInit(): void {
  }
  ngOnDestroy() {
    while (this.subs.length) {
      this.subs.shift().unsubscribe();
    }
    if (this.overlayRef?.hasAttached()) {
      this.overlayRef.detach()
    }
  }

  createValueText() {
    if (!this.value) {
      this.valueText = ''
      return;
    }
    if (this.value?.start && this.value?.end) {
      this.valueText = moment(this.value.start).format('YYYY-MM-DD HH:mm:ss') + ' ~ ' + moment(this.value.end).format('YYYY-MM-DD HH:mm:ss');
    } else if (this.value.start_time_window && this.value.end_time_window) {
      const item = getButtonList().find(i => isEqualTimeOverride(i.value as TimeOverride, this.value))
      if (item) {
        this.valueText = item.name;
      } else {
        this.valueText = `${Math.abs(this.value.start_offset)} ${this.i18nText('timeOverride.unit.' + this.value.start_time_window)} ${this.i18nText('timeOverride.unit.' + (this.value.start_offset <= 0 ? 'before' : 'after'))}
           ~
           ${Math.abs(this.value.end_offset)} ${this.i18nText('timeOverride.unit.' + this.value.end_time_window)} ${this.i18nText('timeOverride.unit.' + (this.value.end_offset <= 0 ? 'before' : 'after'))}`
      }
    }else if(this.value?.start && this.value.end_time_window){
      this.valueText = `${moment(this.value.start).format('YYYY-MM-DD HH:mm:ss')}
      ~
      ${Math.abs(this.value.end_offset)} ${this.i18nText('timeOverride.unit.' + this.value.end_time_window)} ${this.i18nText('timeOverride.unit.' + (this.value.end_offset <= 0 ? 'before' : 'after'))}`

    }else if(this.value.start_time_window && this.value?.end){
       this.valueText = `${Math.abs(this.value.start_offset)} ${this.i18nText('timeOverride.unit.' + this.value.start_time_window)} ${this.i18nText('timeOverride.unit.' + (this.value.start_offset <= 0 ? 'before' : 'after'))}
       ~
       ${moment(this.value.end).format('YYYY-MM-DD HH:mm:ss')}`
    }
     else {
      this.valueText = ''
    }
  }

  valueChange() {
    this.onChange(this.value)
    this.createValueText();
    this.hidePicker();
  }

  showPicker() {
    if (this.disabled) {
      return;
    }
    this.attachOverlay();
    this.open = true;
    this.openChange.emit(true)
  }
  hidePicker() {
    this.detachOverlay();
    this.open = false;
    this.openChange.emit(false)
  }
  clearValue(ev) {
    ev.stopPropagation();
    this.valueText = ''
    this.value = null;
    this.onChange(null);
  }

  private createOverlay() {
    const strategy = this.overlay.position()
      .flexibleConnectedTo(this.elRef)
      .withPositions(defaultPosition);
    const config = new OverlayConfig({
      positionStrategy: strategy,
      hasBackdrop: true,
      backdropClass: 'tt-mask'
    });
    this.overlayRef = this.overlay.create(config);
    const backdropSub = this.overlayRef.backdropClick().subscribe(v => {
      this.hidePicker();
    });
    this.subs.push(backdropSub);
  }

  private attachOverlay() {
    if (!this.overlayRef) {
      this.createOverlay();
    }
    this.overlayRef.attach(this.templateGlobalPortals)
  }

  private detachOverlay() {
    if (!this.overlayRef) {
      return;
    }
    this.overlayRef.detach()
  }

}
