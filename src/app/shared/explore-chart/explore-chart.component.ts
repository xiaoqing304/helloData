import {
  ChangeDetectionStrategy,
  ChangeDetectorRef,
  Component,
  ElementRef,
  EventEmitter,
  HostBinding,
  Input,
  NgZone,
  OnDestroy,
  OnInit,
  Output,
  ViewChild
} from '@angular/core';
import {ChartService} from "../../core/services/chart.service";
import {ChartType, Column, columnsInit, DataSource} from "../tt-chart/chart";
import {CommonService} from "../../core/services/common.service";
import {ChartOption, TtChartComponent} from "../tt-chart/tt-chart.component";
import {transformToRetentionLine, transposeDataSourceByField} from "../utils/dataTransform";
import {copyFn, dateMoment} from "../tt-chart/chart/utils";
import {formatNumber, isBlank, timeOverrideToTimeField} from "../utils/unit";
import {TTOption} from "../tt-cascader/interface";
import {ExploreService, Tab} from "../../core/services/explore.service";
import {take, tap} from "rxjs/operators";
import {getUuid} from "../utils/generator";
import {InputBoolean, NzMessageService} from "ng-zorro-antd";
import {combineLatest, merge, Subscription} from "rxjs";
import {downloadDataSource} from "../utils/xlsx";
import {ChartStrategy} from "../tt-chart/chart/strategy/strategy";
import {ChartTypeControls} from "./interface";
import {ChartControl, controlConfig, createChartControl} from "./chart-control";
import {ChartFilter, ChartState, ChartStyle, Func, SliderConfig, ViewStyle} from "../../interface/base";
import {LabelOption} from "@antv/g2/esm/interface";
import {SettingsService} from "../../core/services/settings.service";
import { TimeOverride } from 'src/app/interface/cohort';
import { DeviceService } from 'src/app/core/services/device.service';
import momentTz from 'moment-timezone';

@Component({
  changeDetection: ChangeDetectionStrategy.OnPush,
  selector: 'app-explore-chart',
  templateUrl: './explore-chart.component.html',
  styleUrls: ['./explore-chart.component.less']
})
export class ExploreChartComponent implements OnInit, OnDestroy {

  private t: Tab;

  @Input() set tab(v: Tab) {
    if (this.t !== v && v) {
      this.t = v;
      setTimeout(() => {
        this.init();
      })
    }
  }

  get tab() {
    return this.t;
  }

  @Input() size: 'small' | 'default' = 'default';
  @Input() @InputBoolean() showDownload: boolean;
  @Input() @InputBoolean() disableAutoSize: boolean;
  @Input() @InputBoolean() disableViewSwitch: boolean;
  @Input() @InputBoolean() allowCheckRetention: boolean;
  @Input() view: ViewStyle;
  @Input() topN: number = 10;
  private history: { type: string, dataSource: DataSource, facetCfg: any, sliceCfg: any }[] = [];

  chartControls: ChartTypeControls = createChartControl(controlConfig);
  controls: ChartControl[] = [];
  ViewStyle = ViewStyle;
  chartType: ChartType;
  controlType: string;
  sourceData: DataSource;
  chartData: DataSource;
  tableData: DataSource;
  funnelRateDataSource: DataSource;
  facetList: string[][] = [];
  activeFace: string[] | boolean;
  useBrush: boolean;
  slider: SliderConfig;
  sliceIndex: number;
  activeSliceField: string;
  sliceValue: string;
  chartStyleSettingVisible = false;
  chartStyle: ChartStyle;
  sliceOptions: TTOption[] = [];
  @Input() loading = false;
  funnelRateTrend = false;
  chartOptions: ChartOption<any>;
  config = {
    titleFormatter: (title, column, dataArr,timezone?:string) => {
      return this.chartService.timeLineTitleFormat(title, this.chartData,timezone);
    }
  }
  watchCollapsedChangeSub: Subscription;
  @ViewChild(TtChartComponent, {static: false}) chartComp: TtChartComponent;
  @Output() viewTypeChange = new EventEmitter<string>()
  @Output() viewUpdated = new EventEmitter()
  @Output() stateChange = new EventEmitter<ChartState | null>()
  @Output() plotClick = new EventEmitter()
  @HostBinding('class.is_mobile') get isMobile () {
    return this.deviceService.isMobile;
  }
  constructor(
    public el: ElementRef,
    private chartService: ChartService,
    private settingsService: SettingsService,
    private commonService: CommonService,
    private exploreService: ExploreService,
    private ngZone: NgZone,
    private changeDetectorRef: ChangeDetectorRef,
    private message :NzMessageService,
    private deviceService: DeviceService,
  ) {
  }

  get username() {
    return this.commonService.username;
  }

  get userBack() {
    return this.commonService.userImgBase64
  }

  get usernameClassName() {
    return this.commonService.usernameClassName
  }

  hasControl(type: ChartControl['type']) {
    return this.controls.some(i => i.type === type);
  }

  get sliceActive() {
    return !!this.controls.find(i => i.type === 'slice')?.state.active;
  }

  get hasHistory() {
    return this.history.length;
  }

  get notRange() {
    return [ViewStyle.bar, ViewStyle.stair, ViewStyle.pie, ViewStyle.number, ViewStyle.distribution, ViewStyle.funnel].includes(this.view) || this.chartData?.columnValues.time?.length === 1;
  }

  get showControl() {
    return this.showDownload || !!this.controls?.length;
  }

  get matrixStyles () {
    return this.size === 'small' ? {height: '320px'} : {height: 'calc(100vh - 185px)', 'min-height': '320px'};
  }

  get pathTopLinks() {
    return this.tab?.chartOriginData?.result?.[0].paths;
  }

  get useSlider() {
    return this.slider?.x?.show || this.slider?.y?.show;
  }

  get showLabel(){
    return !!this.settingsService.showLabel
  }

  ngOnInit(): void {
    this.watchCollapsedChangeSub = merge(
      this.chartService.collapsedChange,
      this.deviceService.viewChange$
    ).subscribe(v => {
      setTimeout(() => {
        this.chartComp?.chart?.resize()
      }, 300)
    })
  }

  getInitialState(): ChartState {
    return this.tab.formData?.EAP?.state || {};
  }

  ngOnDestroy() {
    this.stateChange.emit(this.getInitialState());
    this.watchCollapsedChangeSub.unsubscribe();
  }

  init(isReset?: boolean) {
    if (this.tab.formData.drill_state?.display_param?.combine_after_top) {
      this.topN = this.tab.formData.drill_state.display_param.combine_after_top;
      if (this.topN > 100) {
        this.topN = 10;
      }
    }
    this.initDataSource();
    this.initControl();
    this.fixNotRangeChart();
    this.initFact();
    this.initState(isReset)
    this.changeDetectorRef.detectChanges();
  }

  initState(isReset?: boolean) {
    if (this.tab.formData?.EAP?.state && !isReset) {
      const {type, face, slice, filter, isFunnelRate, slider, styles, isRetainTrend} = this.tab.formData.EAP.state as ChartState;
      this.slider = slider;
      this.chartStyle = styles;
      let filters = [...(filter || [])];
      if (this.tab.formData.EAP.custom?.hideOthers) {
        this.sourceData.columns.forEach(item => {
          if (item.type === 'Dimension') {
            filters.push({
              field: item.name,
              values: this.sourceData.columnValues[item.name].filter(i => i !== 'All others')
            })
          }
        })
      }
      if (filters?.length) {
        this.chartData = this.filterDatasource(filters, this.sourceData)
        if (this.chartData.rateDataSource) {
          this.chartData.rateDataSource = this.filterDatasource(filter, this.sourceData.rateDataSource)
        }
      }
      this.funnelRateTrend = this.view === ViewStyle.funnel_trend ? !!isFunnelRate : false;
      if (this.view === ViewStyle.retention_matrix && isRetainTrend) {
        this.view = ViewStyle.time;
        this.chartData = transformToRetentionLine(this.sourceData, this.tab.formData.EAP.state, this.tab.queryParam?.drill_state?.end?.time);
      }
      if (type) {
        this.chartType = type as ChartType;
      }
      if (face) {
        this.history.push({
          type: this.controlType,
          dataSource: this.chartData,
          facetCfg: null,
          sliceCfg: null
        })
        this.activeFace = face;
        this.createChart({facet: true, facetDimension: this.activeFace})
        const ctr = this.controls.find(i => i.type === 'facet');
        if (ctr) {
          this.controlType = ctr.type;
          ctr.active();
          this.updateControls(ctr)
        }
        return;
      } else if (slice) {
        this.history.push({
          type: this.controlType,
          dataSource: this.chartData,
          facetCfg: null,
          sliceCfg: null
        })
        this.activeSliceField = slice.field;
        this.sliceValue = slice.value;
        const values = this.chartData.columnValues[this.activeSliceField || 'time'];
        this.sliceOptions = values.map(i => ({label: dateMoment(i).format('YYYY/MM/DD HH:mm:ss'), value: i}))
        const ctr = this.controls.find(i => i.type === 'slice');
        if (ctr) {
          this.controlType = ctr.type;
          ctr.active();
          this.updateControls(ctr)
        }
        this.sliceChange()
        return;
      }
    }
    this.createChart();
  }

  filterDatasource(filters: ChartFilter[], datasource: DataSource) {
    const data = datasource.data;
    const columnValues = {...datasource.columnValues}
    filters.forEach(({field, values}) => {
      columnValues[field] = values;
    })
    return {
      ...datasource, columnValues,
      data: data.filter(value => filters.every(f => f.values.includes(value[f.field])))
    };
  }

  initDataSource() {
    const doubleYField = this.tab.showPercent ? 'timeCompare' : ''
    const dataSource = this.chartService.createChartDataSource(this.tab.queryParam, this.tab.chartOriginData, this.view === ViewStyle.table, doubleYField);
    if (!dataSource || !dataSource.columns.length || !dataSource.data.length) {
      this.tab.is_success= 'FAILED';
      return
    }
    this.history = [];
    this.chartData = this.sourceData = dataSource;
    if (this.view === ViewStyle.funnel_trend) {
      this.tableData = transposeDataSourceByField(dataSource, 'dim_stable');
    } else if (this.view === ViewStyle.retention_tendency || this.view === ViewStyle.retention_matrix) {
      this.tableData = this.chartService.createChartDataSource(this.tab.queryParam, this.tab.chartOriginData, true);
    } else if (dataSource.columnValues.measure?.length > 1) {
      this.tableData = transposeDataSourceByField(dataSource, 'measure')
    } else if (dataSource.columnValues.group?.length > 1) {
      this.tableData = transposeDataSourceByField(dataSource, 'group')
    } else if (this.view !== ViewStyle.samples &&
      (dataSource.columnValues.timeCompare?.length > 1)) {
      this.transposeTimeCompareDataSource(dataSource);
    } else {
      this.tableData = dataSource;
    }
  }

  initControl() {
    this.setType();
    this.updateControls(this.chartControls[this.view])
    this.controls.forEach(i => i.clearActive());
    this.getControl(this.controlType)?.active();
  }

  initFact() {
    this.activeFace = false;
    this.facetList = createFacetList(this.chartData);
    const facetControl = this.getControl('facet');
    if (facetControl) {
      facetControl.state.list = this.facetList;
    }
  }

  transposeTimeCompareDataSource(dataSource: DataSource) {
    const percentDataSource = transposeDataSourceByField(dataSource, 'timeCompare');
    const percentCol = percentDataSource.columns.find(i => i.name === String(dataSource.columnValues.timeCompare[1]))
    const originCompareCol: Column = {name: '_origin_' + dataSource.columnValues.timeCompare[1], type: "Axis", dataType: 'Linear', labelFormat: this.chartService.numberFormatFn, alias: percentCol.alias};
    const originCol = percentDataSource.columns.find(i => i.name === String(dataSource.columnValues.timeCompare[0]))
    if (this.tab.showPercent || this.view === ViewStyle.number) {
      this.chartData = percentDataSource;
      this.tableData = {...percentDataSource, columns: percentDataSource.columns.filter(i => i.name !== percentCol.name).concat({...originCompareCol, axis: 'y'}, percentCol)}
    } else {
      this.tableData = {...percentDataSource, columns: percentDataSource.columns.filter(i => i.name !== percentCol.name).concat(originCompareCol)}
    }
  }

  emitState() {
    const state: ChartState = {isFunnelRate: this.funnelRateTrend, slider: this.slider, styles: this.chartStyle};
    if (this.history.length) {
      state.type = this.chartType;
      if (this.activeFace) {
        state.face = this.activeFace
      } else if (this.sliceActive) {
        state.slice = {
          field: this.activeSliceField,
          value: this.sliceValue
        }
      }
    }
    this.stateChange.emit({...this.getInitialState(), ...state});
  }

  createChart(cfg?: { [k: string]: any }) {
    this.emitState();
    const options: ChartOption<any> = {
      type: this.chartType,
      scrollLegend: this.size === 'small',
      showStepRate: this.view.includes('funnel'),
      dataSource: this.view === ViewStyle.funnel_trend && this.funnelRateTrend && !cfg?.slice ? this.chartData.rateDataSource : this.chartData,
      xAxisTimeBase: this.view === ViewStyle.retention_tendency ? 'end' : this.settingsService.xAxisTimeBase,
      showChainRatio: this.settingsService.showChainRatio,
      showLabel:this.settingsService.showLabel,
      slider: this.slider,
      chartStyle: this.chartStyle,
      ...cfg,
      ...this.config
    }
    if (this.chartData.isRetentionLine) {
      options.customToolTip = this.retentionLineTootTip;
    }
    if (this.view === ViewStyle.retention_tendency) {
      options.customToolTip = this.retentionTootTip
    }
    if (this.view === ViewStyle.stair) {
      options.forceSort = true
    }
    if (this.view === ViewStyle.box) {
      options.percentileNames = ['最小分位', '低位', '中位', '高位', '最大分位', '平均数']
    }
    if (options.type === 'map' || options.slice?.type === 'map') {
      const geoName = this.tab.queryParam.view.split('_')[1];
      this.chartService.loadMapJSON(geoName).subscribe(v => {
        options.mapJSON = v;
        this.setChartOption(options)
      })
      return;
    }
    if (this.view === ViewStyle.path) {
      options.showDepthName = true;
      options.depthNameFormat = (depth: number) => Math.abs(this.tab.queryParam.drill_state.path_param.preceding_events) === depth ? '目标事件' : depth;
      if (this.tab.queryParam.drill_state?.aggregators[0]?.func === Func.Unique) {
        options.tooltipExtraDomStr = () => `
        <div style="color: #777;font-size: 12px;line-height: 20px;border-top: 1px dashed #ececec;margin-top: 5px;">去重统计时，同一用户可能在多条路径发生行为，因此去向总和、来源总和可能会大于节点人数。</div>
        <div style="color: #777;font-size: 12px;line-height: 20px;">去重统计时，不再展示Others节点，因此去向总和、来源总和也可能小于节点人数。</div>
      `
      }
    }
    this.setChartOption(options)
  }

  setChartOption(options: ChartOption<any>) {
    this.chartOptions = options;
    this.viewUpdated.emit();
    this.changeDetectorRef.detectChanges();
    setTimeout(() => this.listenChartEvents());
    if (this.showLabel) {
      setTimeout(() => {
        const yColumn = this.chartData.columns.find(i => i.axis === 'y');
        if (yColumn && this.chartComp && this.chartComp.chart) {
          const chart = this.chartComp.chart.getGChart();
          chart.geometries.forEach(geo => {
            if (['line' , 'interval'].includes(geo.type) && this.chartComp.chart.type !== 'pie') {
              geo.label({
                fields: [yColumn.name],
                callback: (v) => ({
                  content: yColumn.labelFormat?.(v, 'chart')
                }),
                cfg: {
                  style: {
                    fill: '#888'
                  },
                  layout: {
                    type: 'app-hide-overlap',
                  },
                }
              } as LabelOption)
            }
          })
          chart.render();
        }
      }, 100);
    }
  }

  getControl(type): ChartControl {
    return this.controls.find(i => i.type === type)
  }

  listenChartEvents() {
    const chart = this.chartComp?.chart?.getGChart();
    if (!chart) {
      return;
    }
    if (this.slider?.y?.show) {
      chart.on('ySliderValueChange', ([start, end]) => {
        this.slider.y.start = start;
        this.slider.y.end = end;
        this.emitState();
      })
    }
    if (this.slider?.x?.show) {
      chart.on('slider:valuechanged', (ev) => {
        const [s, e] = ev.gEvent.originalEvent.value;
        this.slider.x.start = s;
        this.slider.x.end = e;
        this.emitState();
      })
    }
    // 监听 plotClick 事件
    chart.on('plot:click', (evt) => {
      const point = evt.target.get('origin'); // 获取被点击的图表元素对应的数据点
      // timeOverrideToTimeField
      let time:TimeOverride =  {}
      if (point.data.time) {
        let hour = dateMoment(parseInt(point.data.time)).format('YYYY/MM/DD HH:mm:ss').split(' ')[1]
        if (hour === '00:00:00') {
          time.start = dateMoment(parseInt(point.data.time)).subtract(1,'day').valueOf()
          time.end = parseInt(point.data.time)
        } else {
          time.start = dateMoment(parseInt(point.data.time)).subtract(1,'hour').valueOf()
          time.end = parseInt(point.data.time)
        }
        this.plotClick.emit(timeOverrideToTimeField(time,'Asia/Shanghai'))
      }
    });
  }


  fixNotRangeChart() {
    if (this.notRange) {
      const time = this.chartData.columns.find(i => i.name === 'time');
      if (time) time.axis = null;
    }
  }

  setType() {
    switch (this.view) {
      case ViewStyle.time:
      case ViewStyle.retention_tendency:
      case ViewStyle.retention_matrix:
      case ViewStyle.funnel_trend:
      case ViewStyle.geo_trend:
        this.chartType = 'line';
        this.controlType = 'line';
        const x = columnsInit(this.chartData).xColumns[0];
        if (x && this.chartData.columnValues[x.name].length === 1) {
          this.onlyOneTimeUnitColumnFix();
          const view = this.view === ViewStyle.funnel_trend ? 'funnel' :
             this.isMapSlice() ? 'map' : this.chartData.columns.some(ii => ii.stack) ? 'pie' : 'bar';
          this.controlType = this.chartType = view;
          this.updateControls(this.getControl('slice'))
        }
        break
      case ViewStyle.funnel:
        this.controlType = 'funnel';
        this.chartType = 'funnel';
        break
      case ViewStyle.bar:
      case ViewStyle.pie:
      case ViewStyle.stair:
        this.chartType = this.view;
        this.controlType = this.view;
        this.onlyOneTimeUnitColumnFix();
        break;
      case ViewStyle.distribution:
        this.controlType = 'bar';
        this.chartType = 'bar';
        break;
      case ViewStyle.geo:
        this.controlType = 'map';
        this.chartType = 'map';
        this.onlyOneTimeUnitColumnFix();
        if (this.chartData.columns.filter(i => !i.axis && i.type == 'Dimension').length) {
          this.controlType = 'bar';
          this.chartType = 'bar';
        }
        break;
      case ViewStyle.samples:
        this.controlType = 'table';
        return;
      case ViewStyle.number:
        break;
      case ViewStyle.path:
        this.chartType = 'path';
        break;
      case ViewStyle.table:
        this.controlType = 'table';
        break;
      case ViewStyle.box:
        this.chartType = 'box';
        break
    }
  }

  isMapSlice() {
    return this.view === ViewStyle.geo_trend && this.chartData.columns
      .filter(i => !i.axis && i.type == 'Dimension' && this.chartData.columnValues[i.name].length > 1).length === 1
  }

  onlyOneTimeUnitColumnFix() {
    const columns = [...this.chartData.columns];
    for (let i = 0; i < columns.length; i++) {
      const key = columns[i].name
      if (key === 'time' && this.chartData.columnValues.time.length <= 1 ||
        key !== 'dimension' && !columns[i].axis && this.chartData.columnValues[key].length === 1 && columns.length > 2) {
        columns.splice(i, 1)
        i--;
      } else if (!this.view.includes('funnel') && key === 'dimension' || key === 'dim_stable') {
        columns[i].axis = 'x'
      }
    }
    this.chartData.columns = columns;
  }

  needFetchData(type) {
    if (
      ![ViewStyle.table, ViewStyle.time, ViewStyle.bar, ViewStyle.stair, ViewStyle.pie, ViewStyle.retention_tendency].includes(this.view) ||
      type === 'time' && ViewStyle.time === this.view ||
      type === this.view
    ) {
      return false
    }
    if (type === 'table') {
      return !this.tableData || this.tableData.data.some(i => i.dimension === 'All others');
    } else {
      return !this.chartData || this.getSeriesLimit(this.chartData) > this.topN + 1;
    }
  }

  getSeriesLimit(dataSource: DataSource) {
    const first = dataSource.data[0];
    if (!first) return;
    const dimKeys = dataSource.columns.filter(i => i.type === 'Dimension' && !i.stack).map(i => i.name);
    return dataSource.data.filter(i => i.time === first.time && dimKeys.every(k => i[k] === first[k])).length
  }

  fetchData(type) {
    this.loading = true;
    const queryParams = JSON.parse(JSON.stringify(this.tab.queryParam));
    const uuid = getUuid()
    queryParams.client_qid = uuid;
    queryParams.drill_state.display_param = {
      combine_after_top: type === 'table' ? 100000000 : this.topN
    };
    queryParams.realView = type;
    return this.exploreService.exploreChart(queryParams, true)
      .pipe(
        tap((res) => {
          if (res && res.status === 'success') {
            const dataSource = this.chartService.createChartDataSource(this.tab.queryParam, res, type === 'table');
            if (type === 'table') {
              this.tableData = dataSource;
            } else {
              this.chartData = dataSource;
              this.fixNotRangeChart();
              this.createChart()
            }
            if (dataSource.columnValues.timeCompare?.length > 1) {
              this.transposeTimeCompareDataSource(dataSource);
            }
            this.loading = false;
            this.viewUpdated.emit();
            this.changeDetectorRef.detectChanges();
          } else {
            // todo
          }
        })
      )
  }

  onControlClick(control: ChartControl) {
    if (control.cate === 'chart' && control.state.active) {
      return;
    }
    this.history.push({
      type: this.controlType,
      dataSource: this.chartData,
      facetCfg: {
        activeFace: this.activeFace
      },
      sliceCfg: {
        sliceActive: this.sliceActive,
        activeSliceField: this.activeSliceField,
        sliceOptions: this.sliceOptions,
        sliceValue: this.sliceValue,
        type: this.chartType
      }
    });
    this.updateState(control);
    this.viewTypeChange.emit(control.type)
  }

  updateState(control: ChartControl, onBack?: boolean) {
    if (this.needFetchData(control.type)) {
      this.fetchData(control.type).subscribe();
    }
    this.useBrush = false;
    this.controlType = control.type;
    switch (control.type) {
      case "table":
        setTimeout(() => {
          this.viewUpdated.emit()
        })
        break;
      case "facet":
        this.getControl('slice')?.clearActive();
        this.facet();
        break;
      case "slice":
        this.getControl('facet')?.clearActive();
        this.slice();
        break;
      case "brush":
        this.toggleBrush();
        break;
      default:
        this.chartType = control.type as ChartType;
        if (this.activeFace) {
          this.createChart({facet: true, facetDimension: this.activeFace})
        } else if (this.sliceActive && control.cate === 'chart') {
          this.sliceChange();
        } else {
          this.createChart()
        }
    }
    control.active();
    this.updateControls(control);
  }

  slice() {
    if (!this.sliceActive) {
      this.activeSliceField = this.activeSliceField || 'time';
      const values = this.chartData.columnValues[this.activeSliceField];
      if (isBlank(this.sliceOptions)) {
        this.sliceOptions = values.map(i => ({label: dateMoment(i).format('YYYY/MM/DD HH:mm:ss'), value: i}))
      }
      this.sliceValue = this.sliceValue ?? values[this.sliceIndex >= 0 ? this.sliceIndex : values.length - 1];
      this.sliceChange();
    } else {
      this.reset();
    }
  }

  facet(onBack?: boolean) {
    if (!onBack) {
      if (!this.activeFace) {
        this.activeFace = this.facetList[0]
      } else {
        const idx = this.facetList.indexOf(this.activeFace as string[]);
        this.activeFace = this.facetList[idx + 1] || false;
      }
    }
    if (this.activeFace) {
      this.createChart({facet: true, facetDimension: this.activeFace})
    } else {
      this.reset()
    }
  }

  toggleBrush() {
    const chart = this.chartComp.chart.getGChart()
    if (this.useBrush) {
      chart.removeInteraction('brush')
      this.chartComp.drawChart();
    } else {
      chart.interaction('brush')
    }
    this.useBrush = !this.useBrush;
    this.updateControls(this.getControl('brush'))
  }

  download(type: string) {
    const {view} = this.tab.queryParam
    const {start, end} = this.tab.queryParam.drill_state;
    const name = `${view}-${momentTz.tz(start.time,this.tableData.timezone).format('YYYY_MM_DD_HH_mm_ss')}-${momentTz(end.time,this.tableData.timezone).format('YYYY_MM_DD_HH_mm_ss')}`
    switch (type) {
      case 'image':
        this.chartComp.downloadImage(name)
        return;
      case 'csv':
      case 'xlsx':
      case 'xls':
      case 'origin':
        const isOrigin = type === 'origin';
        const ex = type === 'origin' ? 'csv' : type;
        if (this.needFetchData('table')) {
          this.fetchData('table').pipe(take(1)).subscribe(v => {
            downloadDataSource(name, ex, this.tableData, this.settingsService.xAxisTimeBase, isOrigin)
          })
        } else {
          downloadDataSource(name, ex, this.tableData, this.settingsService.xAxisTimeBase, isOrigin)
        }
        return
    }
  }

  get activeSliceIndex() {
    return this.sliceOptions.findIndex(i => i.value === this.sliceValue);
  }

  sliceMove(num: number) {
    const idx = this.activeSliceIndex + num;
    if (idx < 0 || idx > this.sliceOptions.length - 1) {
      return;
    }
    this.sliceValue = this.sliceOptions[idx]?.value;
    this.sliceChange()
  }

  sliceChange() {
    this.createChart({
      slice: {
        field: this.activeSliceField,
        value: this.sliceValue,
        type: ['pie', 'bar', 'funnel', 'stair', 'map'].includes(this.chartType) ? this.chartType :
          this.isMapSlice() ? 'map' :
            this.view === ViewStyle.funnel_trend ? 'funnel' : undefined
      }
    })
  }

  funnelTrendChange() {
    this.stateChange.emit({...this.getInitialState(), isFunnelRate: this.funnelRateTrend})
    this.createChart();
  }

  back() {
    const state = this.history.pop()
    const control = this.getControl(state.type);
    this.chartData = state.dataSource;
    if (state.type === 'facet') {
      this.activeFace = state.facetCfg?.activeFace;
    } else if (state.type === 'slice') {
      this.activeSliceField = state.sliceCfg?.activeSliceField;
      this.sliceOptions = state.sliceCfg?.sliceOptions;
      this.sliceValue = state.sliceCfg?.sliceValue;
    }
    this.updateState(control, true);
  }

  reset() {
    this.init(true);
  }

  updateControls(control: ChartControl) {
    if (!control?.childControls) return;
    const controls = control?.childControls || [];
    this.controls = controls.filter(i => i.visibleFn(this.chartData, this.view));
  }

  retentionTootTip = (title, data, chart) => {
    const formatStr = 'YYYY-MM-DD' + (this.chartData.timeWindow === 3600 * 1000 ? ' HH:mm' : ' ddd');
    const unit = this.chartData.timeWindow === 3600 * 1000 ? '小时内' : '日';
    const titleDate = dateMoment(title);
    title = titleDate.isValid() ? titleDate.format(formatStr) : dateMoment(data[0]?.data?.time).format(formatStr);
    const {yColumns, xColumns, dimensions} = chart.strategy as ChartStrategy;
    const dataSource = chart.dataSource as DataSource;
    const visibleDims = dimensions.some(i => dataSource.columnValues[i.name].length > 1) || yColumns.length > 1 ?
      dimensions.filter(i => dataSource.columnValues[i.name].length > 1) : dimensions;
    const dataStr = data
      .sort((a, b) => b.value - a.value)
      .map(item => {
        const yCol = yColumns.find(i => String(item.data[i.name]) === item.value) || yColumns[0];
        const name = (yColumns.length > 1 ? (yCol.alias || yCol.name) + ' ' : '')
          + visibleDims.map(k => k.labelFormat ? k.labelFormat(item.data[k.name]) : item.data[k.name]).join(' ');
        let value = yCol.labelFormat ? yCol.labelFormat(item.data[yCol.name], 'tooltip') : formatNumber(item.data[yCol.name]);
        if (yCol.state?.hasOrigin) {
          value = `${formatNumber(item.data['_origin_' + yCol.name] || 0)} (${value})`
        }
        const isActive = dimensions.every(i => {
          const active = chart.activeDims.includes(String(item.data[i.name]));
          if (yColumns.length > 1) {
            return active && chart.activeDims.includes(yCol.name)
          } else {
            return active
          }
        });
        const time = item.data.time + (item.data.timeCompare || 0);
        const date = dateMoment(time);
        const retenDate = dateMoment(time + this.chartData.timeWindow * this.tab.formData.drill_state.retention_param.end_action_offset);
        let retenStr = retenDate.format(formatStr);
        let dateStr = date.format(formatStr);
        const className = chart.activeDims.length ? isActive ? 'active' : 'not-active' : '';
        return `<li class="g2-tooltip-list-item ${className}">
              <div style="line-height: 16px">
                <span class="g2-tooltip-marker ${chart.type} ${item.mappingData?.shape}" style="background: ${item.color}"></span>
                <span class="g2-tooltip-name">${name}</span><span class="g2-tooltip-value">${value}</span>
              </div>
              <div style="display: flex;justify-content: space-between;line-height: 16px"><span style="padding-right: 12px;">留存当${unit}人数(${retenStr}): </span><span>${formatNumber(item.data.numerator)}</span></div>
              <div style="display: flex;justify-content: space-between;line-height: 16px"><span style="padding-right: 12px;">初始当${unit}人数(${dateStr}): </span><span>${formatNumber(item.data.denominator)}</span></div>
          </li>
          `;
      }).join('');
    return `
        <div class="g2-tooltip-title">${title}</div>
        <ul class="g2-tooltip-list">
          ${dataStr}
        </ul>
        `;
  }

  retentionLineTootTip = (title, data, chart) => {
    const formatStr = 'YYYY-MM-DD' + (this.chartData.timeWindow === 3600 * 1000 ? ' HH:mm' : '');
    const unit = this.chartData.timeWindow === 3600 * 1000 ? '小时内' : '日';

    const {yColumns, dimensions} = chart.strategy as ChartStrategy;
    const dataSource = chart.dataSource as DataSource;
    const visibleDims = dimensions.some(i => dataSource.columnValues[i.name].length > 1) || yColumns.length > 1 ?
      dimensions.filter(i => dataSource.columnValues[i.name].length > 1) : dimensions;
    const dataStr = data
      .sort((a, b) => b.value - a.value)
      .map(item => {
        const yCol = yColumns.find(i => String(item.data[i.name]) === item.value) || yColumns[0];
        const name = (yColumns.length > 1 ? (yCol.alias || yCol.name) + ' ' : '')
          + visibleDims.map(k => k.labelFormat ? k.labelFormat(item.data[k.name]) : item.data[k.name]).join(' ');
        const value = yCol.labelFormat ? yCol.labelFormat(item.data[yCol.name], 'tooltip') : formatNumber(item.data[yCol.name]);

        const isActive = dimensions.every(i => {
          const active = chart.activeDims.includes(String(item.data[i.name]));
          if (yColumns.length > 1) {
            return active && chart.activeDims.includes(yCol.name)
          } else {
            return active
          }
        });
        const date = dateMoment(item.data.time).subtract(dataSource.timeWindow);
        const retenDate = date.clone().add(dataSource.timeWindow * +title);
        const retenStr = retenDate.format(formatStr);
        let dateStr = date.format(formatStr);
        const className = chart.activeDims.length ? isActive ? 'active' : 'not-active' : '';
        return `<li class="g2-tooltip-list-item ${className}">
              <div style="line-height: 16px">
                <span class="g2-tooltip-marker ${chart.type} ${item.mappingData?.shape}" style="background: ${item.color}"></span>
                <span class="g2-tooltip-name">${name}</span><span class="g2-tooltip-value">${value}</span>
              </div>
              <div style="display: flex;justify-content: space-between;line-height: 16px"><span style="padding-right: 12px;">留存当${unit}人数(${retenStr}): </span><span>${formatNumber(item.data.end)}</span></div>
              <div style="display: flex;justify-content: space-between;line-height: 16px"><span style="padding-right: 12px;">初始当${unit}人数(${dateStr}): </span><span>${formatNumber(item.data.start)}</span></div>
          </li>
          `;
      }).join('');
    return `
        <div class="g2-tooltip-title">第${title}${unit}</div>
        <ul class="g2-tooltip-list">
          ${dataStr}
        </ul>
        `;
  }

  onTypeChange(type: ChartType) {
    const control = this.getControl(type);
    if (control && !control.state.active) {
      control.active();
    }
  }

  sliderVisibleChange(ev, dir: keyof SliderConfig) {
    this.slider = this.slider || {};
    if (!ev) {
      this.slider[dir] = {show: false}
    } else {
      this.slider[dir] = this.slider[dir] || {show: true};
      this.slider[dir].show = ev;
    }
    this.emitState();
    this.createChart();
  }


  onChartStyleOk(v: ChartStyle) {
    this.chartStyle = v;
    this.chartStyleSettingVisible = false;
    this.emitState();
    this.createChart();
  }

  copy(flag :string){
    const splitFlag = flag === 'text' ? ',' : '\t';
    let res = '';
    let columns = []
    for (const key in this.tableData.columnValues) {
      columns.push(key)
    }
    res = columns.join(splitFlag) +'\r\n';
    let tableData = this.tableData.data.map(item =>{
      let data = []
      for (const key of columns) {
        if (key === 'time') {
          data.push(dateMoment(item.time).format('YYYY/MM/DD'))
        }else{
          data.push(item[key])
        }
      }
      return data
    })
    tableData.forEach(item => {
      res+= item.join(splitFlag) + '\r\n'
    })
    copyFn(res)
    this.message.success('已复制到粘贴板')
    return res;

  }
}


function createFacetList(dataSource: DataSource) {
  const fields = dataSource.columns.filter(i => i.type === 'Dimension' && dataSource.columnValues[i.name].length > 1).map(i => [i.name])
  return fields.length > 1 ? [...fields, fields.flatMap(v => v)] : fields;
}
