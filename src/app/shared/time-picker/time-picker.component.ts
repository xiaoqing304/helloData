import {
  Component,
  OnInit,
  ChangeDetectorRef,
  forwardRef,
  Output,
  EventEmitter,
  Input,
  ViewChild,
  ElementRef, OnDestroy, HostBinding
} from '@angular/core';
import {ControlValueAccessor, FormBuilder, NG_VALUE_ACCESSOR} from '@angular/forms';
import {timestamp2Date, isBlank, relativeTime2Timestamp} from '../utils/unit';
import {getCompareModalTitle, getRelativeTimeReg} from '../utils/dictionary';
import {NzModalService} from "ng-zorro-antd";
import {Overlay, OverlayConfig, OverlayRef} from "@angular/cdk/overlay";
import {defaultPosition} from "../time-override-picker/common";
import {TemplatePortalDirective} from "@angular/cdk/portal";
import {Subscription} from "rxjs";
import {TimeField} from "../../interface/base";
import {AppOverlay} from "../../AppOverlay";
import {DeviceService} from "../../core/services/device.service";

const defaultPreciseAlignedTime = ['now', '1 hour ago', '1 day ago', '3 days ago', '1 week ago', '2 weeks ago', '1 month ago']
const defaultStartOfDayTime = ['today', 'yesterday', 'last 1 hour', 'last day', 'last 3 days', 'last week', 'last 2 weeks', 'last month']

@Component({
  selector: 'app-time-picker',
  templateUrl: './time-picker.component.html',
  styleUrls: ['./time-picker.component.less'],
  providers: [{
    provide: NG_VALUE_ACCESSOR,
    useExisting: forwardRef(() => TimePickerComponent),
    multi: true,
  }],
})
export class TimePickerComponent implements OnInit, OnDestroy, ControlValueAccessor {

  showSelectTime = false;
  value: Date;
  valueText: string = '';
  disabled: boolean;
  open: boolean;
  overlayRef: OverlayRef;
  subs: Subscription[] = [];

  @Input() placeholder: string = '';
  @Output() valueChangeEnd = new EventEmitter();
  @Output() openChange = new EventEmitter<boolean>()
  @ViewChild('overlayGlobalTemplate') templateGlobalPortals: TemplatePortalDirective;
  @ViewChild('elRef', {static: false}) elRef: ElementRef;
  @HostBinding('class.is-mobile') get isMobile () {
    return this.deviceService.isMobile
  }
  constructor(
    private deviceService: DeviceService,
    private cdr: ChangeDetectorRef,
    private overlay: AppOverlay,
    private fb: FormBuilder,
    private mds: NzModalService
  ) {
  }


  time: TimeField;
  timeData = [
    {
      title: '精准时间',
      data: defaultPreciseAlignedTime.reduce((res, key) => ({...res, [key]: 0}), {})
    },
    {
      title: '当日起始',
      data: defaultStartOfDayTime.reduce((res, key) => ({...res, [key]: 0}), {})
    }
  ]
  timeTabs = []

  currentTab = 1
  customTimeInput = this.fb.control('')

  /**
   * https://docs.interana.com/HowTos/Use_relative_time_syntax_to_define_query_time_ranges_like_a_pro
   */
  ngOnInit() {
    this.updateTimeList()
    this.getRecordsFormStorage()
  }

  ngOnDestroy() {
    while (this.subs.length) {
      this.subs.shift().unsubscribe();
    }
  }

  // 数据流向: form model 的值同步到 component 内部
  writeValue(v: any) {
    // 数据回填的时候，需要根据desc值为yesterday等计算实际time值
    this.time = {desc: v?.desc, time: v ? relativeTime2Timestamp(v.desc) : null};
    this.valueText = this.time.desc || '';
    this.value = this.time.time ? new Date(this.time.time) : null;
  }

  // 保存 onChange 事件函数, 数据流向:  component 值更新到 form model。
  registerOnChange(fn: (v: any) => void) {
    this.onChange = fn;
  }

  // 保存 onTouched 事件函数, 数据流向: component 值更新到form model
  registerOnTouched(fn: () => void) {
    this.onTouched = fn;
  }

  // 当调用 FormControl 变更状态的Api时得表单状态变为 DISABLED, 数据流向: form model 的状态同步到 component 内部
  setDisabledState() {
    this.cdr.markForCheck();
  }

  onChange: (v: any) => void = () => null;
  onTouched: () => void = () => null;

  datePickChange(v: Date) {
    this.valueText = this.formatStr(v);
  }

  formatStr(v: Date) {
    return timestamp2Date(v.getTime(), 'yyyy-MM-dd HH:mm:ss')
  }

  onOk() {
    this.time = {desc: this.valueText, time: this.value?.getTime()};
    this.onChange(this.time);
    this.hidePicker();
  }

  /** 通过input输入，可以输入相对时间和绝对时间 */
  onKeyup(v: any) {
    const inputValue = v.target.value;
    if (!isBlank(inputValue.trim())) {
      this.time = {desc: inputValue, time: relativeTime2Timestamp(inputValue)};
      this.value = new Date(this.time.time);
      this.onChange(this.time);
      this.onTouched()
    }
  }

  onSelectTime(val) {
    val = val.trim()
    if (!val) return
    this.time = {desc: val, time: relativeTime2Timestamp(val)};
    this.value = new Date(this.time.time);
    this.valueText = this.time.desc;
    this.onChange(this.time);
    this.hidePicker();
    this.addTimeRecords(val)
    this.updateTimeList()
    this.onTouched();
  }

  openCustomModal(tpl, i: number) {
    this.mds.create({
      nzTitle: getCompareModalTitle(),
      nzContent: tpl,
      nzOnOk: () => {
        this.onSelectTime(this.customTimeInput.value)
        this.customTimeInput.reset()
      }
    });
  }

  updateTimeList () {
    this.timeTabs = this.timeData.map(i => {
      return ({
        title: i.title,
        list: Object.keys(i.data).sort((a,b) => i.data[b] - i.data[a])
      })
    })
  }

  addTimeRecords (time: string) {
    if (!time) return
    const {precise_aligned_reg, start_of_day_aligned_reg} = getRelativeTimeReg()
    if (time === 'now' || !isBlank(time.match(precise_aligned_reg))) {
      this.timeData[0].data[time] = this.timeData[0].data[time] ? (this.timeData[0].data[time] + 1) : 1
    } else if (['today', 'yesterday'].includes(time) || !isBlank(time.match(start_of_day_aligned_reg))) {
      this.timeData[1].data[time] = this.timeData[1].data[time] ? (this.timeData[1].data[time] + 1) : 1
    }
    this.setRecordsStorage()
  }

  getRecordsFormStorage() {
    try {
      const timeData = JSON.parse(localStorage.getItem('TIME_STR_RECORDS'))
      if (timeData)  {
        this.timeData = timeData.map((tab, i) => {
          const {title, data} = this.timeData[i]
          return {
            title,
            data: {...data, ...tab.data}
          }
        })
        this.updateTimeList()
      }
    } catch (e) {
      console.error(e)
    }
  }

  setRecordsStorage() {
    localStorage.setItem('TIME_STR_RECORDS', JSON.stringify(this.timeData))
  }

  showPicker() {
    if (this.disabled) {
      return;
    }
    this.attachOverlay();
    this.showSelectTime = false;
    this.open = true;
    this.openChange.emit(true)
  }
  hidePicker() {
    this.detachOverlay();
    this.valueText = this.time?.desc || '';
    this.value = this.time?.time && new Date(this.time?.time);
    this.open = false;
    this.openChange.emit(false)
  }
  clearValue(ev) {
    ev.stopPropagation();
    this.valueText = ''
    this.value = null;
    this.time = {desc: '', time: null};
    this.onChange(this.time);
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
