import {Component, ElementRef, Input, OnInit, ViewChild} from '@angular/core';
import {FormArray, FormBuilder, FormGroup} from '@angular/forms';
import {CommonService} from 'src/app/core/services/common.service';
import {DashboardService} from 'src/app/core/services/dashboard.service';
import {isBlank} from 'src/app/shared/utils/unit';
import {TtI18nBase} from "../i18n/tt-i18n.base";
import {I18nService} from "../../core/services/i18n.service";
import {ViewStyle} from "../../interface/base";

@Component({
  selector: 'app-dashbord-modal',
  templateUrl: './dashbord-modal.component.html',
  styleUrls: ['./dashbord-modal.component.css']
})
export class DashbordModalComponent extends TtI18nBase implements OnInit {

  @Input() group: FormGroup;
  @Input() showSplitDims: boolean
  @ViewChild('inputElement') inputElement: ElementRef;

  constructor(
    private dashboardService: DashboardService,
    private fb: FormBuilder,
    private commonService: CommonService,
    protected i18nService: I18nService
  ) {
    super(i18nService)
  }

  get addChartListArray() {
    return this.group.get('add_chart_list') as FormArray;
  }

  get newDashboardList() {
    return this.group.get('new_dashboard_list') as FormArray;
  }

  dashboardList = [];
  inputVisible = false;
  inputValue = '';
  userName: string;

  /** dashboard list
   * 0. 展示owner dashboard list，前端展示
   * 1. 展示other dashboard list，前端展示
   * 2.
   * 3. 用户创建dashboard时构造 dashboard id 使用
   */
  ngOnInit() {
    this.commonService.getUserInfoCache().subscribe(x => {
      this.userName = x['username'];
    });

    this.dashboardService.listDashboard({ fetch_all: 1 }).subscribe(v => {
      this.dashboardList[2] = v;
      this.dashboardList[1] = this.dashboardList[2].filter(
        x => x.creator.indexOf(this.userName) === -1 && x.status === 1
      );
      this.dashboardList[4] = this.dashboardList[2].filter(x => x.status === 1);
    });
    this.dashboardService.listDashboard({ fetch_all: 0 }).subscribe(v => {
      this.dashboardList[0] = v;
      this.dashboardList[3] = v;
      this.dashboardList[0] = this.dashboardList[0].filter(x => x.status === 1);
    });
  }

  checkChange(e: boolean, dashboardId: string, dashboardName: string): void {
    if (e) {
      this.addChartListArray.push(this.fb.group({
        dashboard_name: this.fb.control(dashboardName),
        dashboard_id: this.fb.control(dashboardId)
      }));
    } else {
      this.addChartListArray.value.map((x, index) => {
        if (x.dashboard_id === dashboardId) {
          this.addChartListArray.removeAt(index);
        }
      });
    }
  }

  showInput(): void {
    this.inputVisible = true;
    this.group.get('tmp_name').setValue('');
    setTimeout(() => {
      this.inputElement.nativeElement.focus();
    }, 10);
  }

  handleInputConfirm(): void {
    this.inputVisible = false;
    const newDashboardName = this.group.get('tmp_name').value;
    /** duplicates 为true代表有重复, 需要直接拒绝  !duplicates */
    let duplicates: boolean;
    /** 检查现有的是否和现有的 dashboard name 重复，找出值就是有重复 */
    duplicates = this.dashboardList[4].find(x => x.name === newDashboardName.trim()) !== undefined;
    /** 检查现有的是否和新增的 dashboard name 重复，找出值就是有重复 */
    if (!duplicates) {
      duplicates = this.newDashboardList.value.find(x => x.name === newDashboardName.trim()) !== undefined;
    }

    if (!isBlank(newDashboardName.trim()) && !duplicates) {
      const presenceMaxId = this.dashboardList[3].length + this.newDashboardList.length;
      const dashboardId = 'dashboard-' + this.group.get('user_name').value + '-' + presenceMaxId.toString();
      /** 判断 dashboard name 是否重复，dashboard name 需要全局唯一 ture 为重复 */
      this.newDashboardList.push(this.fb.group({
        name: this.fb.control(newDashboardName),
        dashboard_id: this.fb.control(dashboardId)
      }));
      this.addChartListArray.push(this.fb.group({
        dashboard_name: this.fb.control(newDashboardName),
        dashboard_id: this.fb.control(dashboardId)
      }));
    } else {
      /** 跳出弹框，提示一下 */
      window.alert('输入的Dashboard Name 不能为空，也不能重复，请重新选择新的Dashboard Name.');
    }
  }

  removeField (i, ev) {
    ev.preventDefault()
    const list = this.group.get('chart_params') as FormArray;
    list.removeAt(i)
  }

  addField(ev) {
    ev.preventDefault()
    const list = this.group.get('chart_params') as FormArray;
    list.push(this.fb.control(null))
  }

  showAlarm () {
    if (!this.showSplitDims) {
      return false
    }
    const query_params = this.group.get('query_params').value
    try {
      return [ViewStyle.time, ViewStyle.bar, ViewStyle.table, ViewStyle.pie, ViewStyle.number].includes(query_params.view)
    } catch (e) {
      return false
    }
  }

  isCompare() {
    if (!this.showSplitDims) {
      return false
    }
    const query_params = this.group.get('query_params').value
    try {
      return !isBlank(query_params.drill_state.time_compare)
    } catch (e) {
      return false
    }
  }

  hasSplitDims () {
    if (!this.showSplitDims) {
      return false
    }
    const query_params = this.group.get('query_params').value
    try {
      return this.dashboardService.hasSplitDimsViewType(query_params.view)
    } catch (e) {
      return false
    }
  }

  createAlarmFromGroup (data?: {[k:string]: any}) {
    data = data || {}
    return this.fb.group({
      alarm_key: data.alarm_key || 'current',
      alarm_operator: data.alarm_operator || '',
      alarm_count: data.alarm_count || null
    })
  }

  addAlarmItem(formArr) {
    formArr.push(this.createAlarmFromGroup())
  }
  deleteAlarmItem (formArr, i) {
    formArr.removeAt(i)
  }

  formatterPercent = (value: number) => `${value || 0} %`;
  parserPercent = (value: string) => value.replace(' %', '');
}
