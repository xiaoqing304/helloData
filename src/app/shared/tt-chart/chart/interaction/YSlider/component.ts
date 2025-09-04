import './component.less'
import {getPos} from "../../../../drag/util";
import throttle from 'lodash/throttle'
import {isNumber} from "../../utils";

export class YSliderComponent {
  private wrap: HTMLElement;
  private start = 0;
  private end = 1;
  private startHandler: HTMLElement;
  private endHandler: HTMLElement;
  private innerBar: HTMLElement;
  private init = {start: 0, end: 0};
  private initPos: number;
  private moveHandler: HTMLElement;
  private maxTitleEl: HTMLElement;
  private minTitleEl: HTMLElement;
  public onChange: (v: [number, number]) => void;
  constructor(
    public container: HTMLElement,
    private cfg: {
      height: number;
      top: number;
      maxTitle?: string;
      minTitle?: string;
      format?: (v: number) => string;
    }
  ) {
    this.createElements();
    this.updateView();
  }

  private createElements() {
    this.wrap = document.createElement('div');
    this.wrap.className = 'y-slider-wrap';
    this.maxTitleEl = document.createElement('span')
    this.minTitleEl = document.createElement('span')
    this.wrap.appendChild(this.maxTitleEl)
    this.wrap.appendChild(this.minTitleEl)
    this.innerBar = document.createElement('div');
    this.innerBar.className = 'y-slider-inner'
    this.innerBar.dataset.po = 'bar';
    this.addListener(this.innerBar);
    this.startHandler = this.createHandler('start');
    this.endHandler = this.createHandler('end');
    this.innerBar.appendChild(this.startHandler);
    this.innerBar.appendChild(this.endHandler);
    this.wrap.appendChild(this.innerBar);
    this.container.appendChild(this.wrap);
    this.addCommonListener();
  }

  private createHandler(className: string) {
    const el = document.createElement('div');
    el.className = 'y-slider-handler ' + className;
    el.dataset.po = className;
    this.addListener(el);
    return el;
  }

  private addListener(el: HTMLElement) {
    el.addEventListener('mousedown', this.onMouseDown)
    el.addEventListener('touchstart', this.onMouseDown)
  }

  private addCommonListener() {
    window.addEventListener('mousemove', this.onMouseMove)
    window.addEventListener('touchmove', this.onMouseMove)
    window.addEventListener('mouseup', this.onMouseUp)
    window.addEventListener('touchend', this.onMouseUp)
  }

  private onMouseDown = (ev) => {
    ev.stopPropagation();
    ev.preventDefault();
    const {y} = getPos(ev)
    this.initPos = y;
    this.init = {start: this.start, end: this.end};
    this.moveHandler = ev.target;
  }

  private onMouseMove = (ev) => {
    if (!this.moveHandler) {
      return
    }
    ev.stopPropagation();
    ev.preventDefault();
    const {y} = getPos(ev)
    const p = this.moveHandler.dataset.po;
    const diffPx = y - this.initPos;
    const height = this.cfg.height;
    const diff = -diffPx / height;
    if (this.moveHandler.dataset.po === "bar") {
      if (this.start + diff < 0) {
        const value = this.validValue('start', diff)
        this.end += value - this.start
        this.start = value;
      } else {
        const value = this.validValue('end', diff)
        this.start += value - this.end
        this.end = value;
      }
    } else {
      this[p] = this.validValue(p as 'start' | 'end', diff);
    }
    this.updateView();
    this.emitChange();
  }

  private onMouseUp = (ev) => {
    if (!this.moveHandler) return
    ev.stopPropagation();
    ev.preventDefault();
    this.moveHandler = null;
    this.emitChange();
  }

  private validValue(key: 'start' | 'end', diff: number) {
    let value = this.init[key] + diff;
    if (key === 'start') {
      value = value < 0 ? 0 : (value > this.end - 0.05 ? this.end - 0.05 : value);
    } else {
      value = value < this.start + 0.05 ? this.start + 0.05 : (value > 1 ? 1 : value);
    }
    return value;
  }

  getValue(): [number, number] {
    return [this.start, this.end];
  }

  updateValue(start: number, end: number) {
    const [s, e] = [start || 0, end || 1].sort();
    this.start = s < 0 ? 0 : !isNumber(s) ? this.start : s;
    this.end = e < 0 ? 0 : !isNumber(e) ? this.end : e;
    this.updateView();
  }

  updateView() {
    this.wrap.style.top = this.cfg.top + 'px';
    this.wrap.style.height = this.cfg.height + 'px';
    const wrapHeight = this.cfg.height;
    this.innerBar.style.bottom = this.start * wrapHeight + 'px';
    this.innerBar.style.height = (this.end - this.start) * wrapHeight + 'px';
    this.maxTitleEl.innerText = this.cfg.maxTitle || '';
    this.minTitleEl.innerText = this.cfg.minTitle || '';
    this.startHandler.innerText = this.cfg.format?.(this.start) || '';
    this.endHandler.innerText = this.cfg.format?.(this.end) || '';
  }

  private emitChange = throttle(() => {
    this.onChange([this.start, this.end])
  }, 100);

  destroy() {
    this.wrap.remove();
  }
}
