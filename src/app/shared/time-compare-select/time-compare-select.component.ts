import {Component, forwardRef, Input, OnInit, TemplateRef, ViewChild, ViewChildren} from '@angular/core';
import {TtI18nBase} from "../i18n/tt-i18n.base";
import {I18nService} from "../../core/services/i18n.service";
import {TimeDescription} from "../../interface/base";
import {getCompareModalTitle, getRelativeTimeReg, getTimeDict} from "../utils/dictionary";
import {NzMessageService, NzModalService, NzSelectComponent} from "ng-zorro-antd";
import {ControlValueAccessor, NG_VALUE_ACCESSOR} from "@angular/forms";
import {isBlank} from "../utils/unit";
import {dateMoment} from "../tt-chart/chart/utils";
import {SettingsService} from "../../core/services/settings.service";

const DAY_TIME_DURATION = 24 * 3600 * 1000;
const defaultOption = [
  {time: -DAY_TIME_DURATION, desc: '1 day before'},
  {time: -7 * DAY_TIME_DURATION, desc: '1 week before'},
  {time: -3 * 7 * DAY_TIME_DURATION, desc: '3 weeks before'},
];
const KEY = '_TIME_COMPARE_OPTIONS_'

@Component({
  selector: 'app-time-compare-select',
  templateUrl: './time-compare-select.component.html',
  styleUrls: ['./time-compare-select.component.less'],
  providers: [
    {
      provide: NG_VALUE_ACCESSOR,
      useExisting: forwardRef(() => TimeCompareSelectComponent),
      multi: true,
    }
  ]
})
export class TimeCompareSelectComponent extends TtI18nBase implements OnInit, ControlValueAccessor {

  value: TimeDescription;
  options: TimeDescription[] = this.getLocalStorageOpts();
  timeCompareCustom = '';
  modalVisible = false;
  modalTitle = getCompareModalTitle();
  hasError = false;
  selectOpen = false;
  @Input() baseTime: string | Date;

  constructor(
    protected i18nService: I18nService,
    private settingsService: SettingsService,
  ) {
    super(i18nService);
  }

  // 数据流向: form model 的值同步到 component 内部
  writeValue(v: TimeDescription) {
    // 数据回填的时候，需要根据desc值为yesterday等计算实际time值
    this.value = v;
  }

  // 保存 onChange 事件函数, 数据流向:  component 值更新到 form model。
  registerOnChange(fn: (v: TimeDescription) => void) {
    this.onChange = fn;
  }

  // 保存 onTouched 事件函数, 数据流向: component 值更新到form model
  registerOnTouched(fn: () => void) {
    this.onTouched = fn;
  }

  // 当调用 FormControl 变更状态的Api时得表单状态变为 DISABLED, 数据流向: form model 的状态同步到 component 内部
  setDisabledState() {
  }

  onChange: (v: TimeDescription) => void = () => null;
  onTouched: () => void = () => null;

  ngOnInit(): void {
  }

  compareFn(c1: { desc: string, time: number }, c2: { desc: string, time: number }): boolean {
    return c1 && c2 ? c1.desc === c2.desc : c1 === c2;
  }

  getLocalStorageOpts(): TimeDescription[] {
    try {
      const options = this.settingsService.compareTimeOptions
        .filter(i => this.checkModelValue(i) && !defaultOption.some(ii => ii.desc === i))
        .map(i => ({desc: i, time: this.timeCompareParams(i)}))
      return [...defaultOption, ...options]
    } catch (e) {
      return defaultOption
    }
  }

  setLocalStorage() {
    this.settingsService.updateCustomSetting('compareTimeOpts', JSON.stringify(this.options.map(i => i.desc)));
  }

  customCompareConfirm() {
    const desc = this.timeCompareCustom?.trim();
    if (!this.checkModelValue(desc)) {
      return
    }
    const value = {desc, time: this.timeCompareParams(desc)};
    if (!this.options.some(i => i.desc === desc)) {
      this.options.push(value);
      this.setLocalStorage();
    }
    this.modalVisible = false;
    this.selectOpen = false;
    this.value = value;
    this.valueChange();
  }

  timeCompareParams(str) {
    if (!isBlank(str)) {
      if (!isBlank(str.match(getRelativeTimeReg().date_now))) {
        return dateMoment(str).valueOf() - dateMoment(this.baseTime).valueOf();
      } else if (!isBlank(str.match(getRelativeTimeReg().precise_aligned_reg))) {
        const result = str.match(getRelativeTimeReg().precise_aligned_reg);
        result[2] = result[2].replace(result[2][0], result[2][0].toUpperCase());
        return (0 - result[1] * getTimeDict()[result[2]]);
      }
    }
    return 0;
  }

  checkModelValue(str): boolean {
    return str && (str.match(getRelativeTimeReg().precise_aligned_reg) || str.match(getRelativeTimeReg().date_reg))
  }

  valueChange() {
    this.onChange(this.value);
  }

}
