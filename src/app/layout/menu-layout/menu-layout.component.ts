import {Component, EventEmitter, HostBinding, Input, OnInit, Output} from '@angular/core';
import {AppReuseStrategy} from "../../routeReuseStrategy";
import {ChartService} from "../../core/services/chart.service";
import {animate, query, stagger, style, transition, trigger} from "@angular/animations";
import {Router, RouterOutlet} from "@angular/router";
import {SettingsService} from "../../core/services/settings.service";
import { DeviceService } from 'src/app/core/services/device.service';

@Component({
  selector: 'app-menu-layout',
  templateUrl: './menu-layout.component.html',
  styleUrls: ['./menu-layout.component.less'],
  animations: [
    trigger('blankWait', [
      transition('* => *', [
        style({ position: 'relative' }),
        query(':enter, :leave', [
          style({
            position: 'absolute',
            top: 0,
            left: 0,
            width: '100%'
          })
        ]),
        query(':enter', [style({visibility: 'hidden'})]),
        query(':leave .app-animation-rotate-inout', [
          style({transform:  'rotateY(0deg)'}),
          animate('200ms linear', style({transform:  'rotateY(90deg)'}))
        ], { optional: true }),
        query(':enter', [
          animate('0ms 0s linear', style({visibility: 'visible'})),
        ]),
        query(':enter .app-animation-rotate-inout', [
          style({transform:  'rotateY(90deg)'}),
          animate('200ms 200ms linear', style({transform:  'rotateY(0deg)'}))
        ], { optional: true }),
      ]),
    ])

  ]
})
export class MenuLayoutComponent implements OnInit {

  isCollapsed = window.innerWidth < 1200;
  resizeTime: any;
  showSider:boolean = true
  @Input() currentSideItems = [];
  @Output() clickMenu = new EventEmitter()
  @HostBinding('class.is_mobile') get isMobile () {
    return this.deviceService.isMobile;
  }
  constructor(
    private configService: SettingsService,
    private chartService: ChartService,
    private router :Router,
    private deviceService: DeviceService,

  ) { }

  ngOnInit(): void {
    this.showSiderFn()
  }

  windowResize = () => {
    clearTimeout(this.resizeTime);
    this.resizeTime = setTimeout(() => {
      this.isCollapsed = window.innerWidth < 1200;
    }, 300);
  };

  menuClick(ev: Event, menu) {
    AppReuseStrategy.deleteRouteSnapshot(this.getPath(menu));
    this.clearDot(menu);
    this.clickMenu.emit(menu)
    if (typeof menu.onClick === 'function') {
      menu.onClick(ev)
    }
  }

  clearDot(menu) {
    if (menu.showDot || menu.showNew) {
      menu.showDot = false;
      menu.showNew = false;
      localStorage.setItem('_visited_history_' + menu.name, '1')
    }
  }

  collapsedChange() {
    this.chartService.menuCollapsedChange();
  }

  prepareRoute(outlet: RouterOutlet) {
    return outlet?.activatedRouteData?.animation;
  }

  getPath(menu) {
    return typeof menu.path === 'function' ? menu.path() : menu.path;
  }
  isLink(menu) {
    return this.getPath(menu).startsWith('http')
  }

  allowVisit(menu): boolean {
    const path = this.getPath(menu);
    return !this.configService.isDisabledRoute(path)
  }

  showSiderFn(){
    let curUrl = this.router.url.includes('iframe=1')
    this.showSider = curUrl ? false : true
  }
}
