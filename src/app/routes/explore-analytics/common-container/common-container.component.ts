import {
  Component,
  EventEmitter,
  HostBinding,
  Input,
  OnDestroy,
  OnInit,
  Output,
  TemplateRef,
  ViewChild
} from '@angular/core';
import { InputBoolean } from 'ng-zorro-antd';
import { DeviceService } from 'src/app/core/services/device.service';
import {AppOverlay} from "../../../AppOverlay";
import {OverlayConfig, OverlayRef} from "@angular/cdk/overlay";
import {TemplatePortalDirective} from "@angular/cdk/portal";
import {DashboardChart} from "../../../interface/dashboard";

@Component({
  selector: 'app-common-container',
  templateUrl: './common-container.component.html',
  styleUrls: ['./common-container.component.less']
})
export class CommonContainerComponent implements OnInit, OnDestroy {

  leftExpand = true;
  isChart = false
  samplesAnalytics = location.href.includes('/explore-analytics/samples')
  retainAnalytics = location.href.includes('/explore-analytics/retain')
  private visible = false;
  private overlayRef: OverlayRef;
  @Input() set drawVisible(v) {
    this.visible = v;
    setTimeout(() => v ? this.showButton() : this.hideButton())
  }
  get drawVisible() {
    return this.visible
  };

  @Input() pageName: string | TemplateRef<any>;
  @Input() dashboardChart: DashboardChart;
  @Input() leftTemplate: TemplateRef<any>;
  @Input() topTemplate: TemplateRef<any>;
  @Input() showSave: boolean;
  @Input() set chartResult(v:boolean){
     this.isChart = v
  }
  get chartResult(){
    return this.isChart
  }

  get leftFormTop(){
    if (this.isMobile ) {
      if (this.chartResult) {
        return '520px'
      }else{
        return this.retainAnalytics ? '170px' :this.samplesAnalytics ? '100px' :'130px'
      }
    }else{
      return '0px'
    }
  }
  @Output() onClickQuery = new EventEmitter<void>()
  @Output() onClickSave = new EventEmitter<{ saveAs: boolean }>()
  @Output() drawVisibleChange = new EventEmitter<boolean>()
  @ViewChild('drawQueryBtn') drawQueryBtn: TemplatePortalDirective;
  @HostBinding('class.is_mobile') get isMobile () {
    return this.deviceService.isMobile;
  }
  constructor(
    private deviceService:DeviceService,
    private overlay: AppOverlay
  ) { }

  ngOnInit(): void {
  }

  ngOnDestroy() {
    this.overlayRef?.dispose();
  }

  isTemplateRef(v: any) {
    return v instanceof TemplateRef;
  }

  get isHorizontal() {
    return this.deviceService.isHorizontal;
  }

  showButton() {
    if (!this.overlayRef) {
      this.overlayRef = this.overlay.create(new OverlayConfig())
    }
    this.overlayRef.attach(this.drawQueryBtn)
  }

  hideButton() {
    this.overlayRef?.detach()
  }
}
