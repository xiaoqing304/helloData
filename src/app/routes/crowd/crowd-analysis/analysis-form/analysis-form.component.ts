import {Component, EventEmitter, OnInit, Output} from '@angular/core';
import {CrowdService} from "../../../../core/services/crowd.service";
import {CrowdListItemModel} from "../../../../interface/crowd";
import {FormBuilder, FormGroup, Validators} from "@angular/forms";
import {d1, d7} from "../../../../shared/utils/date";
import {TtI18nBase} from "../../../../shared/i18n/tt-i18n.base";
import {I18nService} from "../../../../core/services/i18n.service";
import {TableField} from "../../../../interface/base";
import {dateMoment} from "../../../../shared/tt-chart/chart/utils";
import {validateForm} from "../../../../shared/utils/form";
import {ActivatedRoute, Router} from "@angular/router";

@Component({
  selector: 'app-analysis-form',
  templateUrl: './analysis-form.component.html',
  styleUrls: ['./analysis-form.component.less']
})
export class AnalysisFormComponent extends TtI18nBase implements OnInit {

  form: FormGroup = this.fb.group({
    crowdId: [null, Validators.required],
    vsId: [null],
    granularity: ['day', Validators.required],
    groupBy: [[], Validators.required],
    dateRange: [[d7 ,d1]],
    date: [d1],
    trend: [false],
  });
  setDefaultId = true;
  tableFields: TableField[] = [];
  showGroup = false;
  loading = false;
  @Output() chartsChange = new EventEmitter<{charts: any[], params?: any}>()

  constructor(
    private activatedRoute: ActivatedRoute,
    private router: Router,
    private crowdService: CrowdService,
    private fb: FormBuilder,
    protected i18nService: I18nService
  ) {
    super(i18nService);
  }

  vsFilterFn = (item: CrowdListItemModel) => {
    return item.id !== this.form?.get('crowd_id')?.value
  }

  ngOnInit(): void {
    this.getDefaultColumns();
  }

  getDefaultColumns() {
    this.crowdService.getAnalysisDefaultFields().subscribe(v => {
      this.tableFields = v;
      const groupByStr = this.activatedRoute.snapshot.queryParams.groupBy || '';
      const groupBy = groupByStr.split(',').filter(i => i).map(i => +i);
      this.form.patchValue({
        groupBy: groupBy.length ? groupBy.map(i => v.find(ii => ii.id === i)) : v.filter(i => i.official)
      })
      this.patchParamsValues();
    })
  }

  patchParamsValues() {
    if (this.activatedRoute.snapshot.queryParams.id >= 0) {
      this.setDefaultId = false;
      const {id, vsId, date, dateRange} = this.activatedRoute.snapshot.queryParams;
      const patchValue: {[k: string]: any} = {crowdId: +id, vsId: vsId >= 0 ? +vsId : '', trend: true}
      if (dateRange) {
        patchValue.dateRange = dateRange.split(',');
      } else {
        if (date) patchValue.date = date;
        patchValue.trend = false;
      }
      this.form.patchValue(patchValue);
      this.submit();
    }
  }

  dateChange(v) {
    this.form.patchValue({dateRange: [dateMoment(v).clone().subtract(7, 'day').toDate(), dateMoment(v).toDate()]})
  }
  dateRangeChange(v) {
    this.form.patchValue({date: dateMoment(v[1]).toDate()})
  }

  submit() {
    validateForm(this.form).subscribe(v => {
      if (!v) {
        return;
      }
      this.showGroup = false;
      const values = this.form.getRawValue();
      const param = {
        "crowd_id": values.crowdId,
        "vs_crowd_id": values.vsId || -1, // 重要，没有对比人群时填写-1
        "begin_date": (values.trend ? dateMoment(values.dateRange[0]) : dateMoment(values.date)).format('YYYY-MM-DD'),
        "end_date": (values.trend ? dateMoment(values.dateRange[1]) : dateMoment(values.date)).add(1, 'd').format('YYYY-MM-DD'),
        "granularity": "day",
        "group_by":values.groupBy.map(({alias, identifier, type}) => ({alias, identifier, type}))
      }
      const urlQuery: {[k: string]: string} = {
        id: values.crowdId,
        vsId: values.vsId,
        groupBy: values.groupBy.map(i => i.id).join(',')
      }
      if (values.trend) {
        urlQuery.dateRange = values.dateRange.map(i => dateMoment(i).format('YYYY-MM-DD')).join(',');
      } else {
        urlQuery.date= dateMoment(values.date).format('YYYY-MM-DD');
      }
      this.fetchCharts(param, urlQuery);
    })
  }

  fetchCharts(params, queryParams) {
    this.loading = true;
    this.crowdService.getAnalysisCharts(params).subscribe(v => {
      this.router.navigate([location.pathname], {replaceUrl: true, queryParams})
      this.chartsChange.emit({params, charts: v});
      this.loading = false;
    }, error => {
      this.loading = false;
    })
  }

  groupByChange(values) {
    this.chartsChange.emit({charts: values.map(i => ({title: i.alias}))})
  }

}
