import {
  AfterViewInit,
  ChangeDetectionStrategy, ChangeDetectorRef,
  Component, DoCheck,
  ElementRef, EventEmitter,
  Input,
  NgZone,
  OnDestroy, Output,
  ViewChild
} from '@angular/core';
import {ChartConfig, ChartParams, ChartType, DataSource, TtChart, TtChartCfg} from "./chart";
import {InputBoolean} from "ng-zorro-antd";
import {createNameImage, getCanvasElement} from "./chart/utils";
import {downloadBase64} from "../utils/xlsx";

export type ChartOption<T extends keyof ChartParams> = {
  type: T;
  dataSource: DataSource;
} & ChartParams[T];

@Component({
  changeDetection: ChangeDetectionStrategy.OnPush,
  selector: 'tt-chart',
  template: '<div class="chart-wrap" #elWrap></div><ng-content></ng-content>',
  styleUrls: ['./tt-chart.component.less']
})
export class TtChartComponent implements AfterViewInit, OnDestroy {
  chart: TtChart;
  backgroundCvs: HTMLCanvasElement;
  backImg: string;
  onceRender = true;
  private sourceData: DataSource;
  private chartType: ChartType;
  private chartCfg: ChartOption<any>;
  @Input() set chartOptions(v: ChartOption<any>) {
    if (this.chartCfg !== v) {
      this.chartCfg = v;
      if (!this.onceRender) {
        this.drawChart();
      }
    }
  }

  @Input() @InputBoolean() noHistoryTransform: boolean;

  @Input() set type(v: ChartType) {
    if (this.chartType !== v) {
      this.chartType = v;
      this.transformType();
    }
  }

  @Input() set data(v: DataSource) {
    this.sourceData = v;
    if (!this.onceRender) {
      this.drawChart();
    }
  }

  @Input() @InputBoolean() disableAutoSize: boolean;
  @Input() config: ChartConfig;
  @Input() userName: string;
  @ViewChild('elWrap', {static: false}) elementRef: ElementRef;
  @Output() typeChange = new EventEmitter<ChartType>();

  constructor(
    private ngZone: NgZone,
    private changeDetectorRef: ChangeDetectorRef
  ) {
  }

  ngAfterViewInit() {
    setTimeout(() => {
      const el = this.elementRef.nativeElement
      if (!this.disableAutoSize) {
        el.style.position = 'relative';
        el.style.height = el.offsetWidth * 2.75 / 5 + 'px';
      }
      this.onceRender = false;
      if (this.chartCfg) {
        this.drawChart();
      }
    })
  }

  transformType(type?: ChartType) {
    if (this.onceRender) {
      return;
    }
    if (type) this.chartType = type;
    if (this.noHistoryTransform) {
      if (this.sourceData) {
        this.drawChart();
      }
      return;
    }
    this.ngZone.runOutsideAngular(() => {
      this.chart?.transform(this.chartType);
    })
  }

  drawChart() {
    this.ngZone.runOutsideAngular(() => {
      console.log('%c DrawChart', 'color: #1890ff;background: #f6f7f8;border:1px solid #1890ff;border-radius: 2px; padding: 0 4px;')
      if (this.chart) {

        this.chart.off('typeChange', this.typeChangeHandler);
        this.chart.destroy();
      }
      if (this.chartCfg) {
        const cfg: TtChartCfg = {
          ...this.chartCfg,
          container: this.elementRef.nativeElement,
        }
        this.chart = new TtChart(cfg);
        this.chart.on('typeChange', this.typeChangeHandler);
        this.render()
      }
    })
  }

  typeChangeHandler = v => {
    this.typeChange.emit(v);
  }

  render(isUpdate?: boolean) {
    const el = this.elementRef.nativeElement;
    if (!this.backImg) {
      createNameImage(this.userName, el.offsetWidth, el.offsetHeight).then((img) => {
        this.backImg = img.base64;
        this.backgroundCvs = img.cvs;
        el.style.background = `url(${img.base64})`;
      })
    }
    this.chart.render()
    this.changeDetectorRef.detectChanges();
  }

  ngOnDestroy() {
    this.chart?.off('typeChange', this.typeChangeHandler);
    this.chart?.destroy();
  }

  downloadImage(name: string) {
    const cvs = this.getCanvasElement();
    const w = cvs.width;
    const h = cvs.height;
    const scale = w / cvs.offsetWidth;
    const bw = this.backgroundCvs.width * scale;
    const bh = this.backgroundCvs.height * scale;
    const wrap = cvs.cloneNode() as HTMLCanvasElement;
    const ctx = wrap.getContext('2d');
    for (let i = 0; i < w / bw + 1; i++) {
      for (let j = 0; j < h / bh + 1; j++) {
        ctx.drawImage(this.backgroundCvs, i * bw, j * bh, bw, bh)
      }
    }
    ctx.drawImage(cvs, 0, 0);
    const base64 = wrap.toDataURL('image/png')
    downloadBase64(base64, name, 'png')
  }

  getCanvasElement(): HTMLCanvasElement {
    return getCanvasElement(this.chart.activeView.chart)
  }
}
