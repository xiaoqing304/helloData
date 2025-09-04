import {Component, EventEmitter, Input, OnInit, Output} from '@angular/core';
import {isBlank} from "../../../utils/unit";
import {FormArray, FormBuilder, FormControl, ValidationErrors, Validators} from "@angular/forms";
import {Observable, Observer, throwError} from "rxjs";
import {
  addFilterForm,
  addFilterGroupForm,
  checkAllForm,
  dirtyRequired,
  patchFilterGroupForm, tableFieldCompareWith
} from "../../../utils/form";
import {deepCopy} from "@delon/util";
import {
  generateCascader,
  getFieldTypeOperatorDict,
  getFilterOperator,
  getFilterOperatorDict, getMeasureFunc,
  getTimeDict, getTimeWindow
} from "../../../utils/dictionary";
import {CommonService} from "../../../../core/services/common.service";
import {distinctUntilChanged, startWith, switchMap} from "rxjs/operators";
import {NzMessageService} from "ng-zorro-antd";
import {FunnelService} from "../../../../core/services/funnel.service";
import {Mode} from "../../form-modal.type";
import {TtI18nBase} from "../../../i18n/tt-i18n.base";
import {I18nService} from "../../../../core/services/i18n.service";
import {Dataset, TableField} from "../../../../interface/base";

@Component({
  selector: 'app-funnel-edit-modal',
  templateUrl: './funnel-edit-modal.component.html',
  styleUrls: ['./funnel-edit-modal.component.css']
})
export class FunnelEditModalComponent extends TtI18nBase implements OnInit {

  private _visible: boolean = false
  @Input() set visible (val) {
    this.visibleChangeHandler(val)
    this._visible = val
  }
  get visible () {
    return this._visible
  }

  @Input() id: number | string
  @Input() tableId: number
  @Input() mode: Mode = 'New'
  @Output() visibleChange = new EventEmitter<boolean>()
  @Output() cancel = new EventEmitter<boolean>()
  @Output() success = new EventEmitter<any>()
  @Output() error = new EventEmitter()
  dataset = this.cs.getDatasetCache();
  timeWindow = generateCascader(getTimeWindow(['auto']));
  measureFunc = getMeasureFunc().filter(x => x.alias !== 'Activity');
  namePlaceControl = false;
  dimension: TableField[];
  isOkButtonDisabled = true;
  infoLoading = true
  requestLoading = false
  funnelsList = []

  asyncValidator = (control: FormControl) =>
    new Observable((observer: Observer<ValidationErrors | null>) => {
      setTimeout(() => {
        // tslint:disable-next-line: max-line-length
        if (this.mode === 'Edit') {
          observer.next(null);
        } else if (isBlank(String(control.value).trim()) || this.funnelsList.find(x => x.name === control.value)) {
          observer.next({ error: true, duplicated: true });
        } else {
          observer.next(null);
        }
        observer.complete();
      }, 0);
    })

  // tslint:disable-next-line: member-ordering
  form = this.fb.group({
    name: [null, [Validators.required], [this.asyncValidator]],
    table: [null, Validators.required],
    actor: [null, Validators.required],
    filter_need: [false],
    time_window: [null, dirtyRequired],
    restart_on_first_state: [false],
    time_key: {},
    actor_key: [],
    steps: this.initStepsForm(),
    funnel_filter: this.fb.array([])
  });
  initialValue = JSON.parse(JSON.stringify(this.form.getRawValue()));
  allowEdit = true;
  get username () {
    return this.commonService.username
  }

  constructor(
    private cs: CommonService,
    private fb: FormBuilder,
    private funnelService: FunnelService,
    private commonService: CommonService,
    private msg: NzMessageService,
    protected i18nService: I18nService
  ) {
    super(i18nService)
  }

  ngOnInit() {
    this.watchTableChange()
    this.getAllFunnels()
  }

  isSuperman() {
    return this.commonService.isSuperman();
  }

  getAllFunnels () {
    this.funnelService.listFunnels({ fetch_all: 1 }).subscribe(funnels => {
      this.funnelsList = funnels
    })
  }

  initStepsForm () {
    const formArray = this.fb.array([])
    addFilterGroupForm(this.fb, formArray, { step_title: [null, dirtyRequired] });
    addFilterGroupForm(this.fb, formArray, { step_title: [null, dirtyRequired] });
    return formArray
  }

  visibleChangeHandler (visible) {
    if (this.visible === visible) return
    if (visible) {
      setTimeout(() => {
        switch (this.mode) {
          case "New":
            if (typeof this.tableId === 'number') {
              this.form.get('table').disable()
            }
            this.add()
            break;
          case "Copy":
            this.copy()
            break;
          case "Edit":
            this.edit()
        }
      })
    } else {
      this.form.patchValue(this.initialValue);
      patchFilterGroupForm(this.fb, this.form.get('steps') as FormArray, this.initialValue['steps'] , {step_title: [null, dirtyRequired]})
      if (!isBlank(this.initialValue['funnel_filter'])) {
        patchFilterGroupForm(this.fb, this.form.get('funnel_filter') as FormArray, this.initialValue['funnel_filter'], {} )
      }
      this.form.markAsPristine({onlySelf: false})
      this.form.markAsUntouched({onlySelf: false})
      this.namePlaceControl = false;
      this.isOkButtonDisabled = true;
    }
    this.visibleChange.emit(visible)
  }

  add() {
    this.form.patchValue(this.initialValue);
    this.form.markAsPristine({onlySelf: false})
    this.form.markAsUntouched({onlySelf: false})
    this.namePlaceControl = false;
    this.isOkButtonDisabled = true;
    this.infoLoading = false
  }

  edit() {
    this.infoLoading = true
    this.funnelService.getFunnelDetail({ funnel_id: this.id })
      .subscribe(v => {
        /** 等待弹窗页面初始化完成，由于拿到的数据和form数据结构不一致，个别字段需要做转换 */
        setTimeout(() => {
          this.showFunnelDetail(v, 'edit');
          this.allowEdit = this.isSuperman() || v['username'] === this.username
        }, 0);
      });
    this.namePlaceControl = true;
  }

  copy() {
    this.infoLoading = true
    this.funnelService.getFunnelDetail({ funnel_id: this.id })
      .subscribe(v => {
        setTimeout(() => {
          this.showFunnelDetail(v, 'copy');
        }, 0);
      });
    this.namePlaceControl = false;
    this.isOkButtonDisabled = true;
  }

  watchTableChange () {
    /** table的value */
    this.dataset.subscribe((v: Dataset[]) => {
      /** 初始化数据源 */
      this.form.get('table').setValue(v.find(y => y.id === (this.tableId || 10)));
      this.initialValue = JSON.parse(JSON.stringify(this.form.getRawValue()));
      delete this.initialValue['actor_key'];

      /**  数据源变动 */
      this.form.get('table').valueChanges.pipe(
        startWith(this.form.get('table').value),
        distinctUntilChanged(),
        switchMap((x: Dataset) => x.id ? this.cs.getDimensionCache({ table_id: String(x.id) }) : throwError('ID不存在')))
        .subscribe((x) => {

          /** time key */
          this.form.get('time_key').setValue(x.filter(y => y.time_key).map(y => ({
            ...y,
            identifier: y.id,
            type: y.field_type,
          }))[0]);

          /** actor key */
          const actorKey = x.filter(y => y.actor_key).map(y => ({
            ...y,
            identifier: y.id,
            type: y.field_type,
          }))
          this.form.get('actor_key').setValue(actorKey);
          const actorValue = this.form.get('actor').value
          if (actorKey.length && !actorKey.find(i => this.compareFn(i, actorValue))) {
            this.form.get('actor').setValue(actorKey[0]);
          }

          /** dimension */
          this.dimension = x.filter(y => y.field_type !== 'custom_metric' && y.field_type !== 'ratio_metric').map(y => ({
            ...y,
            identifier: y.id,
            type: y.field_type,
          }));

          this.measureFunc = [...this.measureFunc, ...x.filter(y => y.field_type === 'custom_metric' || y.field_type === 'ratio_metric')];
        });
    });
  }

  showFunnelDetail(v: {[k:string]: any}, actionType: string) {
    v['name'] = actionType === 'edit' ? v['name'] : '';
    v['filter_need'] = !isBlank(v['funnel_filter']);
    v['time_window'] = JSON.parse(v['time_window']['desc']);
    v['funnel_filter'] = !isBlank(v['funnel_filter']) ? [{ step_title: null, filter: v['funnel_filter'] }] : [];

    /** 数据源切换会初始化form，所以需要提前patchvalue一次 */
    const {table, ...others} = v
    this.form.patchValue(v);
    patchFilterGroupForm(this.fb, this.form.get('steps') as FormArray, v['steps'] , {step_title: [null, dirtyRequired]})
    if (!isBlank(v['funnel_filter'])) {
      patchFilterGroupForm(this.fb, this.form.get('funnel_filter') as FormArray, v['funnel_filter'], {} )
    }
    setTimeout(() => {
      this.form.patchValue(others);
      this.form.markAsUntouched({onlySelf: false})
      this.form.markAsPristine({onlySelf: false})
      setTimeout(() => {
        this.infoLoading = false
      }, 800)
    })
  }

  checkFormValidation (): Observable<boolean> {
    return new Observable(subscriber => {
      checkAllForm(this.form)
      setTimeout(() => {
        subscriber.next(this.form.valid)
        subscriber.complete()
      })
    })
  }

  handleOk(): void {
    this.checkFormValidation().subscribe(valid => {
      if (!valid) {
        this.msg.error('表单填写有误')
        return
      }
      if (this.mode === 'New' || this.mode === 'Copy') {
        this.funnelService.createFunnel(this.getValid(this.form.getRawValue()))
          .subscribe(v => {
            /** 成功以后重新拉取数据 */
            this.success.emit(this.form.getRawValue())
            this.requestLoading = false
            this.visible = false;
            this.msg.success('创建成功')
            this.commonService.clearDimensionCache()
          },err => {
            this.requestLoading = false
            this.error.emit(err)
          });
      } else if (this.mode === 'Edit') {
        const params = this.getValid(this.form.getRawValue());
        params['id'] = this.id
        this.funnelService.updateFunnel(params)
          .subscribe(v => {
            this.requestLoading = false
            this.success.emit(params)
            this.visible = false;
            this.msg.success('修改成功')
          },err => {
            this.requestLoading = false
            this.error.emit(err)
          });
      }
    })
  }

  getValid(opt: any) {
    const formCopy = deepCopy(opt);
    // 毫秒转换
    formCopy['time_window'] = {
      time: formCopy['time_window'].length === 2
        ? formCopy['time_window'][1] * getTimeDict()[formCopy['time_window'][0]]
        : formCopy['time_window'][0],
      desc: JSON.stringify(formCopy['time_window'])
    };
    // 去掉空的step
    formCopy['steps'] = opt['steps']
      .filter(x => {
        x['filter']['child_filters'] = x['filter']['child_filters']
          .filter(y =>
            !isBlank(y['dim']) && !isBlank(y['operator']) && !isBlank(y['values'])
          );

        return !isBlank(x['filter']['child_filters']);
      });
    // 去掉空的funnel filter
    formCopy['funnel_filter'] = formCopy['filter_need'] ? formCopy['funnel_filter'][0]['filter'] : null;
    return formCopy;
  }

  tableCompare(a: Dataset, b: Dataset) {
    return a && b && a.id === b.id;
  }

  compareFn(c1: any, c2: any): boolean {
    return tableFieldCompareWith(c1, c2)
  }


  handleCancel () {
    this.visible = false
    this.cancel.emit()
  }
}
