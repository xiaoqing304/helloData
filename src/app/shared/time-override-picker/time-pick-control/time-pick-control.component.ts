import {Component, ElementRef, forwardRef, HostBinding, OnInit, ViewChild} from '@angular/core';
import {NG_VALUE_ACCESSOR} from "@angular/forms";
import {DeviceService} from "../../../core/services/device.service";

@Component({
  selector: 'app-time-pick-control',
  templateUrl: './time-pick-control.component.html',
  styleUrls: ['./time-pick-control.component.less'],
  providers: [
    {
      provide: NG_VALUE_ACCESSOR,
      useExisting: forwardRef(() => TimePickControlComponent),
      multi: true
    }
  ]
})
export class TimePickControlComponent implements OnInit {

  value: Date;
  hours = [...Array(24)].map((_, i) => String(i).padStart(2, '0'))
  mins = [...Array(60)].map((_, i) => String(i).padStart(2, '0'))
  sec = [...Array(60)].map((_, i) => String(i).padStart(2, '0'))

  @ViewChild('hourCol', {static: false}) hourCol: ElementRef;
  @ViewChild('minCol', {static: false}) minCol: ElementRef;
  @ViewChild('secCol', {static: false}) secCol: ElementRef;
  @HostBinding('class.is-mobile') get isMobile () {
    return this.deviceService.isMobile
  }
  constructor(
    private deviceService: DeviceService
  ) {
  }

  onChange = (value: Date) => {
  }
  onTouched = () => {
  }

  writeValue(value: Date): void {
    this.value = value
    setTimeout(() => {
      this.updateScrollPosition();
    })
  }

  registerOnChange(fn: (value: Date) => void): void {
    this.onChange = fn;
  }

  registerOnTouched(fn: () => void): void {
    this.onTouched = fn;
  }

  ngOnInit(): void {
  }

  hourChange(item) {
    if (!this.value) {
      this.value = new Date()
    }
    this.value.setHours(+item, 0, 0, 0)
    this.onChange(this.value)
    this.onTouched()
    this.updateScrollPosition();
  }

  minChange(item) {
    if (!this.value) {
      this.value = new Date()
    }
    this.value.setMinutes(+item, 0, 0)
    this.onChange(this.value)
    this.onTouched()
    this.updateScrollPosition();
  }

  secChange(item) {
    if (!this.value) {
      this.value = new Date()
    }
    this.value.setSeconds(+item, 0)
    this.onChange(this.value)
    this.onTouched()
    this.updateScrollPosition();
  }

  updateScrollPosition() {
    const h = this.value?.getHours();
    const m = this.value?.getMinutes();
    const s = this.value?.getSeconds();
    if (this.secCol?.nativeElement) {
      this.scrollTo(this.hourCol.nativeElement, h * 21)
      this.scrollTo(this.minCol.nativeElement, m * 21)
      this.scrollTo(this.secCol.nativeElement, s * 21)
    }
  }

  scrollTo = (() => {
    const map = new WeakMap();
    return (el: HTMLElement, num: number) => {
      if (isNaN(num)) return;
      clearInterval(map.get(el))
      const scrollTop = el.scrollTop;
      let direct = num < scrollTop ? -1 : 1;
      let length = Math.abs(num - scrollTop);
      if (!length) {
        return;
      }
      if (length > 30) {
        direct = length / 30 * direct;
        length = 30;
      }
      map.set(el,
        setInterval(() => {
          el.scrollTop += direct;
          length--;
          if (length <= 0) {
            el.scrollTop = num;
            clearInterval(map.get(el))
            return
          }
        }, 10)
      )
    }
  })()
}
