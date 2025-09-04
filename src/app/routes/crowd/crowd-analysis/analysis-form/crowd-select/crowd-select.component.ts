import {Component, forwardRef, Input, OnInit} from '@angular/core';
import {TTOption} from "../../../../../shared/tt-cascader/interface";
import {NG_VALUE_ACCESSOR} from "@angular/forms";
import {TtI18nBase} from "../../../../../shared/i18n/tt-i18n.base";
import {I18nService} from "../../../../../core/services/i18n.service";
import {CommonService} from "../../../../../core/services/common.service";
import {CrowdService} from "../../../../../core/services/crowd.service";
import {CrowdListItemModel} from "../../../../../interface/crowd";
import {InputBoolean} from "ng-zorro-antd";
import {FormModalService} from "../../../../../shared/form-modal/form-modal.service";


const MY_CROWD = 'MY_CROWD';
const PUBLIC_CROWD = 'PUBLIC_CROWD';

@Component({
  selector: 'app-crowd-select',
  templateUrl: './crowd-select.component.html',
  styleUrls: ['./crowd-select.component.less'],
  providers: [
    {
      provide: NG_VALUE_ACCESSOR,
      useExisting: forwardRef(() => CrowdSelectComponent),
      multi: true
    }
  ]
})
export class CrowdSelectComponent extends TtI18nBase implements OnInit {
  value: any;
  options: TTOption[] = [];
  values: any = [];
  width = '200px';
  placeholder = '请选择';
  list: CrowdListItemModel[] = [];
  compareFn = (a, b) => a === b;
  allowCheck = option => this.isCrowd(option.value);
  columnStyles = [{width: '140px', minWidth: '140px', height: '300px;'}, {width: '560px', height: '300px;'}]

  @Input() filterFn: (item: CrowdListItemModel) => boolean = () => true;
  @Input() @InputBoolean() needDefault: boolean = false;

  constructor(
    private formModalService: FormModalService,
    private crowdService: CrowdService,
    private commonService: CommonService,
    protected i18nService: I18nService
  ) {
    super(i18nService)
  }

  onChange = (value: number) => {
  }
  onTouched = () => {
  }

  writeValue(value: number): void {
    this.value = value;
    this.fixValues();
  }

  registerOnChange(fn: (value: number) => void): void {
    this.onChange = fn;
  }

  registerOnTouched(fn: () => void): void {
    this.onTouched = fn;
  }

  ngOnInit(): void {
    this.fetchCrowdList(true)
  }

  fetchCrowdList(isInit?: boolean) {
    this.crowdService.getCrowdListCache().subscribe(v => {
      this.list = v;
      this.creatOptions();
      if (this.value) {
        this.fixValues();
      } else if (isInit && this.needDefault) {
        const defaultVal = this.options.find(i => i.children.length);
        this.values = [defaultVal.value, defaultVal.children[0].value];
        setTimeout(() => {
          this.valueChange();
        })
      }
    })
  }

  creatOptions() {
    const options: TTOption[] = [
      {label: '我的人群', value: MY_CROWD, children: []},
      {label: '公共人群', value: PUBLIC_CROWD, children: []}
    ];
    this.list.forEach(i => {
      if (!this.filterFn(i)) {
        return;
      }
      const isMy = i.owner.split(',').includes(this.commonService.username);
      options[isMy ? 0 : 1].children.push({
        label: i.name,
        value: i,
      })
    })
    this.options = options;
  }

  isCrowd(val) {
    return ![MY_CROWD, PUBLIC_CROWD].includes(val)
  }

  isOfficial(val) {
    return false
  }

  showCrowdDetail(data) {
    this.formModalService.showCrowdModal(data).subscribe();
  }

  fixValues() {
    const crowd = this.list.find(i => this.value === i.id);
    if (crowd) {
      this.values = [crowd.owner?.split(',').includes(this.commonService.username) ? MY_CROWD : PUBLIC_CROWD, crowd];
    }
  }

  valueChange() {
    this.value = this.values?.length === 2 ? this.values[1]?.id : null;
    this.onChange(this.value);
  }

  searchFilterStr(opts: TTOption[]) {
    return opts.map(i => i.label + (i.value.description || '')).join(' ')
  }
}
