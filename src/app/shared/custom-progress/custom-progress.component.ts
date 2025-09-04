import {AfterViewInit, Component, EventEmitter, Input, OnDestroy, Output} from '@angular/core';

@Component({
  selector: 'app-custom-progress',
  templateUrl: './custom-progress.component.html',
  styleUrls: ['./custom-progress.component.css']
})
export class CustomProgressComponent implements AfterViewInit, OnDestroy {
  private _curPercent = 0
  private _percent: number;
  private timer: any
  @Output() change = new EventEmitter<number>()
  @Input() color: {[key: string]: string} = { '0%': '#108ee9', '50%': '#2db7f5', '100%': '#87d068' }
  @Input() status: 'success' | 'exception' | 'active' | 'normal' = 'active'
  @Input() type: 'line' | 'circle' | 'dashboard' = 'line'
  @Input() format: (percent: number) => string = (percent: number) => percent + '%'
  @Input() showInfo: boolean = true
  @Input() width: number
  @Input() strokeWidth: number
  @Input() unitTime: number = 1000
  @Input() split: number[] = [24, 49, 74, 98]
  @Input() style: any
  @Input() set percent (val: number) {
    if (val !== this._percent) {
      this.runTo(val)
      this._percent = val
    }
  }
  set curPercent (val: number) {
    this._curPercent = val;
    this._percent = val;
    this.change.emit(val)
  }
  get curPercent () {
    return this._curPercent
  }

  constructor() { }

  ngAfterViewInit() {
  }
  ngOnDestroy(): void {
    clearInterval(this.timer)
  }

  private runTo (percent: number) {
    if (percent < this._percent || percent >= this.curPercent) {
      this.curPercent = percent > 100 ? 100 : percent
    }
    clearInterval(this.timer)
    const stopTime = this.split.find(i => percent <= i) || 99
    this.timer = setInterval(() => {
      if (this.curPercent >= stopTime) {
        clearInterval(this.timer)
        return
      }
      this.curPercent++
    }, this.unitTime)
  }

}
