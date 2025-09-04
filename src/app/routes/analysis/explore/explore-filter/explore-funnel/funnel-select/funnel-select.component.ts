import {Component, forwardRef, Input, OnChanges, OnInit, SimpleChanges} from '@angular/core';
import {FunnelService} from "../../../../../../core/services/funnel.service";
import {TTOption} from "../../../../../../shared/tt-cascader/interface";
import {TtI18nBase} from "../../../../../../shared/i18n/tt-i18n.base";
import {I18nService} from "../../../../../../core/services/i18n.service";
import {CommonService} from "../../../../../../core/services/common.service";
import {NG_VALUE_ACCESSOR} from "@angular/forms";
import {FormModalService} from "../../../../../../shared/form-modal/form-modal.service";
import {ExploreFormService} from "../../../explore-form.service";
import {map, mergeMap, shareReplay} from "rxjs/operators";
import {MetaService} from "../../../../../../core/services/meta.service";
import {of} from "rxjs";

const MY_FUNNEL = '_MY_';
const OTHERS_FUNNEL = '_OTHERS_';

@Component({
  selector: 'app-funnel-select',
  templateUrl: './funnel-select.component.html',
  styleUrls: ['./funnel-select.component.less'],
  providers: [
    {
      provide: NG_VALUE_ACCESSOR,
      useExisting: forwardRef(() => FunnelSelectComponent),
      multi: true
    }
  ]
})
export class FunnelSelectComponent extends TtI18nBase implements OnInit, OnChanges {

  value: any;
  options: TTOption[] = [];
  values: any = [];
  width = '100%';
  placeholder = '请选择';
  list: any[] = [];
  funnelList$ = this.funnelService.listFunnels({fetch_all: 1}).pipe(shareReplay(1));
  compareFn = (a, b) => a === b;
  allowCheck = option => this.isFunnelId(option.value);
  @Input() table: number;
  columnStyles = [{width: '140px', minWidth: '140px', height: '300px;'}, {width: '560px', height: '300px;'}]

  constructor(
    private formModalService: FormModalService,
    private funnelService: FunnelService,
    private exploreFormService: ExploreFormService,
    private metaService: MetaService,
    protected commonService: CommonService,
    protected i18nService: I18nService
  ) {
    super(i18nService);
  }

  ngOnChanges(changes: SimpleChanges) {
    if (changes.hasOwnProperty('table')) {
      this.value = null;
      this.fetchFunnelList();
    }
  }

  onChange = (value: number) => {}
  onTouched = () => {}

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

  isOfficial(id) {
    return this.list.find(i => i.id === id)?.official;
  }

  ngOnInit(): void {
    setTimeout(() => {
      this.fetchFunnelList();
    })
  }

  isFunnelId(value) {
    return ![MY_FUNNEL, OTHERS_FUNNEL].includes(value)
  }

  funnelList() {
    return this.funnelList$
      .pipe(mergeMap(v => !this.table ? of(v) : this.metaService.getTableInfo(this.table)
        .pipe(map(dataset => v.filter(i => i.table === dataset.alias)))))
  }

  fetchFunnelList(callback?: (list: any[]) => void) {
    if (callback) {
      this.funnelList$ = this.funnelService.listFunnels({fetch_all: 1}).pipe(shareReplay(1));
    }
    this.funnelList().subscribe(v => {
      this.list = v;
      if (typeof callback === 'function') {
        callback(v);
      }
      const options: TTOption[] = [
        {
          label: '我的漏斗',
          value: MY_FUNNEL,
          children: []
        },
        {
          label: '公共漏斗',
          value: OTHERS_FUNNEL,
          children: []
        }
      ];
      const officialFunnels = [];
      v.forEach(i => {
        const item: TTOption = {
          label: i.name,
          value: i.id,
        }
        if (i.official) {
          officialFunnels.push(item);
        } else if (i.creator === this.commonService.username) {
          options[0].children.push(item);
        } else {
          options[1].children.push(item);
        }
      });
      options[1].children.unshift(...officialFunnels);
      this.options = options.filter(i => i.children.length);
      if (this.value) {
        this.fixValues();
      } else {
        const defaultVal = this.options.find(i => i.children.length);
        this.values = [defaultVal.value, defaultVal.children[0].value];
        this.valueChange();
      }
    })
  }

  fixValues() {
    const funnel = this.list.find(i => this.value === i.id);
    if (funnel) {
      this.values = [funnel.creator === this.commonService.username ? MY_FUNNEL : OTHERS_FUNNEL, funnel.id];
    }
  }

  valueChange() {
    this.value = this.values?.length === 2 ? this.values[1] : null;
    this.onChange(this.value);
  }

  searchFilterStr(opts: TTOption[]) {
    return opts.map(i => i.label + (i.value.description || '')).join(' ')
  }

  showFunnelDetail(id) {
    this.formModalService.showFunnelModal('Edit', id)
      .subscribe(v => v.status === 'Success' && this.fetchFunnelList());
  }
}
