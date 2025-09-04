import {Component, forwardRef, OnInit} from '@angular/core';
import {TTOption} from "../../../../../../shared/tt-cascader/interface";
import {ExploreService} from "../../../../../../core/services/explore.service";
import {Experiment, ExperimentCate} from "../../../../../../interface/ab";
import {ControlValueAccessor, NG_VALUE_ACCESSOR} from "@angular/forms";

@Component({
  selector: 'app-experiment-select',
  templateUrl: './experiment-select.component.html',
  styleUrls: ['./experiment-select.component.less'],
  providers: [
    {
      provide: NG_VALUE_ACCESSOR,
      useExisting: forwardRef(() => ExperimentSelectComponent),
      multi: true
    }
  ]
})
export class ExperimentSelectComponent implements OnInit, ControlValueAccessor {

  value: number;
  values = [];
  experiments: Experiment[] = [];
  experimentsOpt: TTOption[] = [];
  width = '100%';
  placeholder = '请选择';
  compareFn = (a, b) => a === b;
  allowCheck = option => this.isExp(option.value);
  columnStyles = [{width: '140px', minWidth: '140px', height: '300px;'}, {width: '560px', height: '300px;'}]

  constructor(
    private exploreService: ExploreService
  ) { }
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
  ngOnInit(): void {
    this.getExperiments();
  }

  fixValues() {
    if (!this.value) {
      this.values = [];
      return;
    }
    if (this.experimentsOpt?.length) {
      const matched = this.experiments.find(i => i.id === this.value);
      if (matched) {
        this.values = [matched.category_type, matched];
      } else {
        this.values = [];
      }
    }
  }

  isExp(value: any) {
    return typeof value === 'object' && value.id;
  }

  getExperiments() {
    this.exploreService.getExperiments().subscribe(list => {
      this.experiments = list;
      const res: TTOption[] = [
        {label: '我进行中的实验', value: ExperimentCate.MyRunning, showChildrenEmpty: true, children: []},
        {label: '我已关闭的实验', value: ExperimentCate.MyClosed, showChildrenEmpty: true, children: []},
        {label: '其他实验', value: ExperimentCate.Others, showChildrenEmpty: true, children: []}
      ];
      list?.forEach((item, i) => {
        let cateOpt = res.find(i => i.value === item.category_type) || res[2];
        cateOpt.children.push({label: item.name, value: item})
      });
      this.experimentsOpt = res;
      this.fixValues();
    })
  }

  valueChange() {
    this.value = this.values.length ? this.values[1].id : null;
    this.onChange(this.value);
  }
}
