import {Injectable, NgZone, OnDestroy} from '@angular/core';
import {forkJoin, merge, Subject, Subscription} from "rxjs";
import {Dataset, TableField, ViewStyle} from "../../../interface/base";
import {FormArray, FormBuilder, FormControl, FormGroup, Validators} from "@angular/forms";
import {distinctUntilChanged, filter, map, mergeMap, startWith, tap, throttleTime} from "rxjs/operators";
import {CommonService} from "../../../core/services/common.service";
import {ChartQuery} from "../../../interface/query";
import {
  addMeasureForm,
  createFilterGroup,
  createPathParamForm,
  patchFilterForm,
  patchFilterGroupForm
} from "../../../shared/utils/form";
import {getMeasureFunc} from "../../../shared/utils/dictionary";
import {isBlank, timestamp2Date} from "../../../shared/utils/unit";
import {dateMoment} from "../../../shared/tt-chart/chart/utils";
import {deepCopy} from "@delon/util";
import {SettingsService} from "../../../core/services/settings.service";
import {MetaService} from "../../../core/services/meta.service";

@Injectable()
export class ExploreFormService implements OnDestroy {

  private form: FormGroup;
  private tableChangeSubject = new Subject<number>();
  private viewChangeSubject = new Subject<ViewStyle>();
  private onPatchValueSubject = new Subject<ChartQuery>();
  private subs: Subscription[] = [];
  private isLock = false;
  private tableChanged = false;
  private tableFields: TableField[] = [];
  private dataset: Dataset;

  onPatchValue = this.onPatchValueSubject.asObservable();

  constructor(
    private fb: FormBuilder,
    private ngZone: NgZone,
    private cs: CommonService,
    private metaService: MetaService,
    private configService: SettingsService,
  ) {
  }

  ngOnDestroy(): void {
    console.log('Destroy');
    this.form = null;
    this.tableChangeSubject.complete();
    this.viewChangeSubject.complete();
    this.subs.forEach(i => i.unsubscribe());
  }

  lock() {
    this.isLock = true;
    console.log('Lock')
  }

  unlock() {
    this.isLock = false;
    console.log('UnLock')
  }

  registerForm(form: FormGroup): void {
    console.log('Reg')
    this.form = form;
    const tableChange = this.form.get('table').valueChanges.pipe(startWith(this.form.get('table').value), distinctUntilChanged());
    const viewChange = this.form.get('view').valueChanges.pipe(startWith(this.form.get('view').value), distinctUntilChanged());
    let changes: (number | string)[] = [];
    this.subs.push(
      merge(tableChange, viewChange)
        .pipe(filter(() => !this.isLock), tap(v => changes.push(v)))
        .pipe(throttleTime(10, undefined, {leading: false, trailing: true}))
        .pipe(mergeMap((v) => {
          this.tableChanged = changes.some(i => typeof i === "number");
          changes = [];
          const table = this.form.get('table').value;
          const view = this.form.get('view').value;
          console.log('%c[EmitChange]', 'background: orange;padding: 2px 6px;color: #fff;', table, view, this.tableChanged)
          return forkJoin([
            this.cs.getDatasetCache().pipe(map(list => list.find(i => i.id === +table))),
            this.getTableField(table),
            this.configService.getDefaultFormValue(view, +table)
          ]).pipe(map(([dataset, list, query]) => {
            this.tableFields = list;
            this.dataset = dataset;
            if (query) {
              query.drill_state.table_info = dataset;
            }
            return {query, view, table: +table}
          }))
        }))
        .subscribe(({query, view, table}) => {
          const patchData = query || this.defaultFixedPatchData(view);
          this.patchFormValues({...patchData, view, table});
        })
    );
  }

  patchFormValues(values: ChartQuery) {
    this.onPatchValueSubject.next(values)
    this.patch(values);
  }

  private getTableField(table) {
    return forkJoin([
      this.cs.getDimensionCache({table_id: String(table)}),
      this.metaService.getTableInfo(table),
    ])
      .pipe(map(([v, t]) => {
        const actor_key = v.find(i => i.actor_key && i.source_name === t.actor_columns[0]);
        const time_key = v.find(i => i.time_key);
        this.form.patchValue({
          drill_state: {
            actor_key,
            time_key
          },
        })
        return v;
      }))
  }

  private createBoxForm() {
    const boxSetting = this.fb.group({
      dim: [null, Validators.required],
      min: [5, this.createRangeValidator('', 'low')],
      low: [25, this.createRangeValidator('min', 'center')],
      center: [50, this.createRangeValidator('low', 'high')],
      high: [75, this.createRangeValidator('center', 'max')],
      max: [95, this.createRangeValidator('high', '')],
      avg: [false]
    });
    (this.form.get('drill_state') as FormGroup).setControl('box_setting', boxSetting);
     boxSetting.setParent((this.form.get('drill_state') as FormGroup))
  }

  private createRangeValidator(minKey: string, maxKey: string) {
    return (control: FormControl) => {
      const errs = Validators.required(control)
      if (errs) {
        return errs;
      }
      if (minKey && control && control.parent && control.value <= control.parent.get(minKey).value) {
        return {rangeError: true}
      }
      if (maxKey && control && control.parent && control.value >= control.parent.get(maxKey).value) {
        return {rangeError: true}
      }
    }
  }

  private patch(data: Partial<ChartQuery>) {
    console.log('%c[Patch]', 'background: green;padding: 2px 6px;color: #fff;', data.view, data.table);
    if (data.view === ViewStyle.box && !this.form.get('drill_state.box_setting')) {
      this.createBoxForm();
    }
    this.fixFormArray(data)
    this.form.patchValue(data);
    console.log('%c[PatchEnd]', 'background: green;padding: 2px 6px;color: #fff;')//, JSON.parse(JSON.stringify(this.form.getRawValue())));
  }

  private fixFormArray(data: Partial<ChartQuery>) {
    const form = this.form;
    // @ts-ignore;
    const {aggregators, filter_group, path_param, basic_group} = data?.drill_state || {};
    const aggreFormArray = form.get('drill_state.aggregators') as FormArray;
    const filterGroupForm = form.get('drill_state.filter_group') as FormArray;
    let basicGroup = form.get('drill_state.basic_group') as FormGroup;
    if (!basicGroup) {
      const childFiltersArray = this.fb.array([])
      basicGroup = createFilterGroup(this.fb, {name: 'basic filter'}, childFiltersArray);
      const parent = form.get('drill_state') as FormGroup;
      parent.setControl('basic_group', basicGroup);
      basicGroup.setParent(parent);
    }
    patchFilterForm(this.fb, basicGroup.get('filter.child_filters') as FormArray, basic_group?.filter?.child_filters || [], true)
    // 创建统计量Form
    if (aggreFormArray) {
      while (aggreFormArray.length !== aggregators?.length) {
        if (aggreFormArray.length < aggregators?.length) {
          addMeasureForm(this.fb, aggreFormArray, getMeasureFunc());
        } else if (aggreFormArray.length > 1 && aggreFormArray.length > aggregators?.length) {
          aggreFormArray.removeAt(0)
        } else {
          break
        }
      }
    }
    // 创建筛选组及子筛选的Form
    if (filterGroupForm) {
      patchFilterGroupForm(this.fb, filterGroupForm, filter_group || [], {name: ['']}, true)
    }

    if (data.view?.includes('retention')) {
      const startFilter = form.get('drill_state.retentionStartFilter.filter.child_filters') as FormArray;
      const endFilter = form.get('drill_state.retentionEndFilter.filter.child_filters') as FormArray;
      startFilter && patchFilterForm(this.fb, startFilter, data.drill_state.retentionStartFilter?.filter?.child_filters || [{}])
      endFilter && patchFilterForm(this.fb, endFilter, data.drill_state.retentionEndFilter?.filter?.child_filters || [{}])
    }


    if (data.view === ViewStyle.path && path_param) {
      const pathParam = form.get('drill_state.path_param')
      if (!pathParam) {
        const state = form.get('drill_state') as FormGroup
        const pathForm = createPathParamForm(this.fb, path_param)
        pathForm.setParent(state)
        state.setControl('path_param', pathForm)
      } else {
        patchFilterForm(this.fb, pathParam.get('target_event.filter.child_filters') as FormArray, path_param.target_event?.filter?.child_filters || [])
      }
    }
  }

  private defaultFixedPatchData(view) {
    const curData = this.form.getRawValue();
    const {group_by, aggregators, actor_key, time_key} = curData.drill_state;
    const needClearData: any = {
      drill_state: {}
    }
    Object.assign(needClearData, this.getTableData());
    if (view === ViewStyle.retention_tendency || view === ViewStyle.retention_matrix) {
      Object.assign(needClearData, this.getDefaultRetentionTime())
    }
    if ([ViewStyle.samples, ViewStyle.retention_matrix, ViewStyle.retention_tendency].includes(view as ViewStyle)) { // 无time compare
      needClearData['drill_state']['time_compare'] = null;
      needClearData['drill_state']['show_time_compare'] = false;
    }

    if (view === ViewStyle.retention_matrix) {
      needClearData['drill_state']['retention_param'] = {
        end_action_offset: 0,
        end_action_time_window: 'day'
      };
    } else if (view === ViewStyle.retention_tendency) {
      needClearData['drill_state']['retention_param'] = {
        end_action_offset: 1,
        end_action_time_window: 'day'
      };
    }

    if (view === ViewStyle.distribution) {
      needClearData.drill_state.distribute_param = {
        distribution_by: {
          func: 'count_distinct',
          dim: actor_key,
          aggregator_title: 'count unique ' + (actor_key?.alias || '')
        },
        actor_key_value: actor_key?.alias || ''
      }
    }

    switch (view) {
      case ViewStyle.funnel_trend:
        needClearData['drill_state']['time_window'] = ['Days', 1];
        break;
      case ViewStyle.time:
      case ViewStyle.box:
        needClearData['drill_state']['time_window'] = ['auto']
        break;
      default:
        needClearData['drill_state']['time_window'] = ['off']
    }

    switch (view) { // 处理measure
      case ViewStyle.samples:
      case ViewStyle.distribution:
        // 没有measure
        needClearData['drill_state']['aggregators'] = [];
        needClearData['drill_state']['show_group_by'] = true;
        break;
      case ViewStyle.bar:
      case ViewStyle.number:
      case ViewStyle.pie:
      case ViewStyle.retention_matrix:
      case ViewStyle.retention_tendency:
        // 只有一个measure
        needClearData['drill_state']['aggregators'] = aggregators?.slice(0, 1) || [];
        break;
      case ViewStyle.path:
        needClearData.drill_state.path_param = {
          target_event: {
            type: 'common_filter',
            filter: {
              type: 'logical',
              operator: 'and',
              child_filters: [{
                type: 'compare',
                dim: null,
                operator: null,
                values: null,
              }],
            },
            actor_column: this.form.get('drill_state.actor_key').value?.id,
            funnel_step: {
              funnel_id: null,
              step: 1
            }
          }
        }
        break
    }

    switch (view) { // groupBy
      case ViewStyle.number: // 无GroupBy
      case ViewStyle.retention_matrix: // 无GroupBy
      case ViewStyle.retention_tendency: // 无GroupBy
      case ViewStyle.box:
        needClearData['drill_state']['show_group_by'] = true;
        needClearData['drill_state']['group_by'] = [];
        break;
      case ViewStyle.time: // 时间组合存在时无GroupBy
        needClearData['drill_state']['show_group_by'] = true;
        if (group_by.length > 4) {
          needClearData['drill_state']['group_by'] = group_by.slice(0, 4);
        }
        break;
      case ViewStyle.distribution:
        needClearData['drill_state']['show_group_by'] = true;
        if (group_by.length > 1) {
          needClearData['drill_state']['group_by'] = group_by.slice(0, 1);
        }
        break;
      default: // 默认show
        needClearData['drill_state']['show_group_by'] = true;
        if (group_by.length > 5) {
          needClearData['drill_state']['group_by'] = group_by.slice(0, 5);
        }
    }
    if (this.tableChanged) {
      needClearData['drill_state']['group_by'] = [];
    }

    switch (view) { // filters
      case ViewStyle.number:
      case ViewStyle.samples: // 没有filter组合
      case ViewStyle.retention_matrix: // 没有filter组合
      case ViewStyle.retention_tendency: // 没有filter组合
        needClearData['drill_state']['filter_type'] = 'basic';
        needClearData['drill_state']['filter_group'] = isBlank(curData['drill_state']['filter_group']) ?
          [] : [curData['drill_state']['filter_group'][0]];
        break;
    }

    return needClearData;
  }

  private getTableData() {
    try {
      const tableInfo = this.dataset;
      const extInfo = JSON.parse(tableInfo.ext_info);
      const data = {
        drill_state: {
          table_info: deepCopy(tableInfo),
          sample: !tableInfo.in_clickhouse
        }
      }
      if (extInfo.end_time && new Date(extInfo.end_time).getTime() < Date.now()) {
        const end = new Date(extInfo.end_time);
        const start = new Date(end.getTime() - 1000 * 60 * 60 * 24)
        Object.assign(data.drill_state, {
          start: {
            desc: timestamp2Date(start.getTime(), 'yyyy-MM-dd HH:mm:ss'),
            time: start.getTime()
          },
          end: {
            desc: timestamp2Date(end.getTime(), 'yyyy-MM-dd HH:mm:ss'),
            time: end.getTime()
          }
        })
      }
      return data
    } catch (e) {
      return {}
    }
  }

  private getDefaultRetentionTime() {
    const day = dateMoment().startOf('d').subtract(1, 'd')
    const end = this.form.get('view').value === ViewStyle.retention_matrix ? day.clone().add(1, 'd') : day
    return {
      start: {
        desc: day.clone().subtract(1, 'd').format('YYYY-MM-DD HH:mm:ss'),
        time: day.clone().subtract(1, 'd').valueOf()
      },
      end: {
        desc: end.format('YYYY-MM-DD HH:mm:ss'),
        time: end.valueOf()
      }
    }
  }
}
