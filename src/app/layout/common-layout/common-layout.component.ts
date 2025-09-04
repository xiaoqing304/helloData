import {Component, EventEmitter, HostBinding, HostListener, Input, OnInit, Output, TemplateRef} from '@angular/core';
import {NavigationEnd, Router} from '@angular/router';
import { NzDrawerService, NzModalService } from 'ng-zorro-antd';
import {CommonService} from "../../core/services/common.service";
import {DeviceService} from "../../core/services/device.service";
import {CurrentAppInfoComponent} from '../../shared/current-app-info/current-app-info.component';
import {MenuListComponent} from './menu-list/menu-list.component';
@Component({
  selector: 'app-common-layout',
  templateUrl: './common-layout.component.html',
  styleUrls: ['./common-layout.component.less']
})
export class CommonLayoutComponent implements OnInit {
  forbidTip = !!sessionStorage.getItem('FORBID_MOBILE_TIP');
  tipHide = !!localStorage.getItem('HIDE_MOBILE_TIP');
  disableClick = false;
  showHeader :boolean = true

  @Input() headerTemplate: TemplateRef<any>;
  @Output() onClickLogo = new EventEmitter<MouseEvent>()
  @HostBinding('class.is_mobile') get isMobile () {
    return this.deviceService.isMobile;
  }
  constructor(
    private router:Router,
    private deviceService: DeviceService,
    private commonService: CommonService,
    private modalService:NzModalService,
    private drawerService:NzDrawerService
  ) { }

  get isHome(){
    return location.pathname.startsWith('/home')
  }
  get isHorizontal() {
    return this.deviceService.isHorizontal
  }
  get mobileShowHead() {
    return this.deviceService.mobileShowHead
  }

  ngOnInit(): void {
    this.showHeaderFn()
    this.router.events.subscribe(x => {
      if (x instanceof NavigationEnd) {
        // 当导航成功结束时执行
        this.commonService
          .postLogAccessPage({table_id: 1, page: `/thor${x['url'].split('?')[0]}`})
          .subscribe();
      }
    });
  }

  fullScreen() {
    this.deviceService.changeHorizontal(!this.isHorizontal)
  }

  hideTip() {
    if (this.disableClick) {
      return;
    }
    this.tipHide = !this.tipHide
    localStorage.setItem('HIDE_MOBILE_TIP', this.tipHide ? '1' : '');
  }

  dragEnd() {
    setTimeout(() => {
      this.disableClick = false
    }, 100)
  }

  showHeaderFn(){
    let curUrl = this.router.url.includes('iframe=1')
    this.showHeader = curUrl ? false : true
  }

  showAppInfo(){
    this.modalService.create({
      nzContent:CurrentAppInfoComponent,
      nzWidth: 350,
      nzBodyStyle:{padding:'0',height:'400px'},
      nzMaskClosable: true,
      nzFooter: null,
    })

  }

  showMenuDrawer(){
    const draw = this.drawerService.create({
      nzTitle: null,
      nzContent: MenuListComponent,
      nzWidth: 250,
      nzPlacement: 'left',
      nzClosable:false,
      nzBodyStyle: {padding:'0'},
      nzHeight: "calc(100% - 155px)"
    });
  }

  onScroll(ev: Event) {
    this.deviceService.onViewScroll(ev)
  }
}
