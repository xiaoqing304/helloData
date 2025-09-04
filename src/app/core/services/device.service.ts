import {Injectable, OnDestroy} from '@angular/core';
import {BehaviorSubject, fromEvent, Subscription} from "rxjs";
import {debounceTime, distinctUntilChanged, tap} from "rxjs/operators";
import {getCookie} from "../../shared/utils/cookie";
import throttle from 'lodash/throttle'

@Injectable({
  providedIn: 'root'
})
export class DeviceService implements OnDestroy {

  private isHor = false
  private isM = false;
  private change = new BehaviorSubject({mobile: this.isM, horizontal: this.isHor});
  private viewChange: Subscription;
  private lastScrollPos = 0
  private showHead = true;

  constructor() {
    this.listenViewChange();
  }

  ngOnDestroy() {
    this.disposeListener();
  }

  get isHorizontal() {
    return this.isHor;
  }

  get isMobile() {
    return this.isM;
  }

  get mobileShowHead() {
    return this.showHead;
  }

  get viewChange$() {
    return this.change.asObservable()
      .pipe(tap(v => 'ViewC'))
      .pipe(distinctUntilChanged((a, b) => a && b && a.mobile === b.mobile && a.horizontal === b.horizontal))
      .pipe(tap(v => 'ViewC2'))
  }

  checkMobile(disTrigger?: boolean) {
    try {
      const forceM = !!getCookie('mobile-view');
      const isMobile = forceM || window.innerWidth < 768 ||
        /Android|webOS|iPhone|iPad|iPod|BlackBerry|IEMobile|Opera Mini/i.test(navigator.userAgent);
      this.changeDeviceStatus(isMobile, disTrigger)
      this.changeHorizontal(this.screenIsHorizontal(), disTrigger)
      if (forceM) {
        document.documentElement.classList.add('in-screenshot')
      }
    } catch (e) {
    }
  }

  changeDeviceStatus(v: boolean, disTrigger?: boolean) {
    this.isM = v;
    if (v) {
      document.documentElement.classList.add('app_in_mobile')
    } else {
      document.documentElement.classList.remove('app_in_mobile')
    }
    if (!disTrigger) this.change.next({mobile: this.isM, horizontal: this.isHor});
  }

  listenViewChange() {
    this.viewChange = fromEvent(window, 'resize')
      .pipe(debounceTime(500))
      .subscribe(v => this.checkMobile())
    this.checkMobile(true);
  }

  disposeListener() {
    this.viewChange.unsubscribe();
  }

  changeHorizontal(v: boolean, disTrigger?: boolean) {
    this.isHor = v;
    if (v) {
      document.documentElement.classList.add('horizontal')
    } else {
      document.documentElement.classList.remove('horizontal')
    }
    if (!disTrigger) this.change.next({mobile: this.isM, horizontal: this.isHor})
  }

  getOrientation() {
    if (window.screen?.orientation) {
      return window.screen?.orientation.angle
    } else {
      return window.orientation;
    }
  }

  screenIsHorizontal() {
    const o = this.getOrientation();
    return o === 90 || o === -90
  }

  onViewScroll = throttle((ev: Event) => {
    // @ts-ignore
    const y = ev.target.scrollTop;
    if (y - this.lastScrollPos > 50) {
      this.showHead = false;
    } else if (!this.showHead && y - this.lastScrollPos < -50 || y === 0) {
      this.showHead = true;
    }
    this.lastScrollPos = y;
  }, 300, { leading: true, trailing: true})
}
