import {
  AfterViewInit,
  Component,
  ContentChild, EventEmitter,
  Input,
  OnInit, Output, Query,
  QueryList,
  TemplateRef, ViewChild,
  ViewChildren
} from '@angular/core';
import {CdkDrag, CdkDragEnd, CdkDragMove, moveItemInArray} from "@angular/cdk/drag-drop";
import {InputBoolean} from "ng-zorro-antd";
import {DashboardChart, DashboardInfo} from 'src/app/interface/dashboard';
import {EventAnalysisParam} from 'src/app/interface/query';
import {TrackServerReqService} from 'src/app/core/services/track-server-req.service';

let i = 0;

interface Rect {
  left: number;
  top: number;
  width: number;
  height: number;
}

@Component({
  selector: 'app-drag-list',
  templateUrl: './drag-list.component.html',
  styleUrls: ['./drag-list.component.css']
})
export class DragListComponent<T extends any> implements OnInit, AfterViewInit {

  @Input() set dataList(val: T[]) {
    val = val || []
    this.renderList = val.map((e, i) => ({x: i % 2 * 50, y: (i / 2 | 0) * 300, data: e}))
    setTimeout(() => {
      this.updatePosition();
    })
  };

  @Input() wrapStyle: { [k: string]: any } = {};

  @Input() set contentStyle(val: ((item: any, index: number) => { [k: string]: string | number }) | {
    [k: string]: string | number
  }) {
    if (typeof val === 'function') {
      this.styleFn = val
    } else {
      this.styleFn = () => val
    }
  };

  @Input() @InputBoolean() disabled = false;
  @Input() wrapClass: string = '';
  @Input() contentClass: string = '';
  @ContentChild(TemplateRef) dragRef: TemplateRef<any>;
  @ViewChildren(CdkDrag) dragItems: QueryList<CdkDrag<HTMLDivElement>>;
  @ViewChild('wrap') wrapContainer: TemplateRef<HTMLDivElement>;
  @Output() onDropped = new EventEmitter<{ list: T[] }>()
  @Input() notInSplit: boolean = true;
  @Input() info: DashboardInfo;
  boundaryId = '__drag-list-wrap-' + i++;
  dragElements: HTMLDivElement[] = [];
  insertIdx = -1;
  changedIndex = -1;
  changedList: any[] = [];
  styleFn: (item: any, index: number) => { [k: string]: string | number } = v => null;
  renderList: any[] = [];
  start: { x: number, y: number } = {x: 0, y: 0}
  startIdx = 0
  targetPosition: { x: number, y: number } = {x: 0, y: 0}
  showPointer = false;
  dragReleased = true;
  pointerStyle = {};

  constructor(
    private tsr: TrackServerReqService,
  ) {
  }

  ngOnInit() {
  }

  ngAfterViewInit(): void {
    setTimeout(() => {
      // @ts-ignore
      this.updatePosition()
    })
  }

  clickTitle($event) {
    !this.dragReleased && $event.preventDefault()
  }

  dragStartHandler(item, index: number) {
    // @ts-ignore
    this.dragElements = this.dragItems.toArray().map(i => i.element.nativeElement);
    this.dragElements.forEach((el, i) => {
      if (index === i) {
        el.style.zIndex = '99'
      }
      el.style.transition = 'all .2s linear';
    })
    item.active = true;
    const {width, height} = this.dragElements[index].getBoundingClientRect();
    this.pointerStyle = {
      left: item.x + '%',
      top: item.y + 'px',
      width: width + 'px',
      height: height + 'px',
    };
    this.showPointer = true;
    this.startIdx = index;
    this.targetPosition = {x: item.x, y: item.y}
    this.changedList = [...this.renderList];
  }

  dragEndHandler() {
    this.dragElements.forEach(el => {
      el.style.transition = ''
      el.style.transform = ''
      el.style.zIndex = '1'
    })
    this.pointerStyle = null;
    this.showPointer = false;
    this.renderList[this.startIdx].active = false;
    this.dragItems.toArray()[this.startIdx].reset()
    if (this.insertIdx >= 0 && this.startIdx !== this.insertIdx) {
      // moveItemInArray(this.renderList, this.startIdx, this.insertIdx)
      this.renderList[this.startIdx].x = this.targetPosition.x
      this.renderList[this.startIdx].y = this.targetPosition.y
      this.renderList[this.startIdx].active = false;
      this.renderList = this.changedList
      this.onDropped.emit({list: this.renderList.map(i => i.data)})
      this.insertIdx = -1
    }
  }

  dragMoveHandler = (() => {
    let time = Date.now();
    return (event: CdkDragMove, item: any, index: number) => {
      const now = Date.now()
      this.dragReleased = false;
      if (now - time < 300) return
      time = now;
      const positions = this.getPosition()
      const insertIdx = this.getInsertIndex(positions, index, event.pointerPosition);
      this.changePosition(this.changedList.indexOf(item), this.changedList.indexOf(this.renderList[insertIdx]))
    }
  })();

  getInsertIndex(rects: Rect[], currentIndex: number, pos: { x: number, y: number }) {
    let i = -1;
    for (let j = 0; j < rects.length; j++) {
      if (j === currentIndex) continue;
      if (pointerEnterRect(pos, rects[j])) {
        i = j;
      }
    }
    return i
  }

  getPosition(els?: HTMLDivElement[]) {
    return (els || this.dragElements).map(i => {
      const {top, left, width, height} = i.getBoundingClientRect()
      return {top, left, width, height, el: i}
    })
  }

  changePosition = (() => {
    let lastIdx;
    return (origin: number, target: number) => {
      if (target < 0) return;
      const idx = this.renderList.indexOf(this.changedList[target])
      this.changedIndex = target;
      if (lastIdx === idx) {
        lastIdx = target
        return
      }
      lastIdx = target
      this.insertIdx = idx
      moveItemInArray(this.changedList, origin, target);
      this.updatePosition(this.changedList, target)
    }
  })()

  updatePosition(list?, keepPosIndex?: number) {
    const dataList = (list || this.renderList);
    const rects = dataList.map((i) => {
      return {
        w: i.data.chart_size / 6,
        h: this.getElHeight(i),
        data: i
      }
    })
    const positions = stackBlock(rects, 4);
    let maxH = 0;
    positions.forEach((item, i) => {
      if (i === keepPosIndex) {
        this.targetPosition = {x: item.x * 25, y: item.y}
        this.pointerStyle = {...this.pointerStyle, top: item.y + 'px', left: this.targetPosition.x + '%'}
        return
      }
      item.rect.data.x = item.x * 25;
      item.rect.data.y = item.y;
      maxH = item.y + item.h > maxH ? item.y + item.h : maxH
    })
    const items = positions.sort((a, b) => (a.y - b.y) || (a.x - b.x)).map(i => i.rect.data);
    dataList.splice(0, dataList.length, ...items);
    // @ts-ignore
    this.wrapContainer.nativeElement.style.height = maxH + 'px';
  }

  getElHeight(item) {
    try {
      const idx = this.renderList.indexOf(item);
      const containerArr = this.dragItems.toArray();
      const el = containerArr[idx].element.nativeElement;
      const rect = el.getBoundingClientRect();
      return getComputedStyle(document.documentElement).transform !== 'none' ? rect.width : rect.height
    } catch (e) {
      return 300
    }
  }

  jumpUrl(chart: DashboardChart): string {
    const path = chart.query_info.includes(`"EAP":`) ? `/explore-analytics/${this.getEventAnalyticsType(chart)}/${this.tsr.appId}` : '/analysis/explore';
    return path + '?chart_id=' + chart.chart_id + '&dashboard_id=' + this.info?.dashboard_id + '&type=dashboard'
      + (this.notInSplit ? '' : '&group_by=' + encodeURIComponent(JSON.stringify(chart.query_params.drill_state.group_by
        .map(({alias, identifier, type}) => ({alias, identifier, type})))));
  }

  getEventAnalyticsType(chart: DashboardChart): EventAnalysisParam['source'] {
    try {
      return JSON.parse(chart.query_info).EAP.source || 'event'
    } catch (e) {
      return 'event'
    }
  }
}

function rectCommonArea(a: Rect, b: Rect) {
  const minX = Math.max(a.left, b.left)
  const minY = Math.max(a.top, b.top)
  const maxX = Math.min(a.left + a.width, b.left + b.width)
  const maxY = Math.min(a.top + a.height, b.top + b.height)
  if (minX <= maxX && minY <= maxY) {
    return (maxX - minX) * (maxY - minY)
  } else {
    return 0
  }
}

function rectArea(rect: Rect) {
  return rect.width * rect.height
}

function stackBlock(rects, wrapWidth) {
  const result = [];
  const insertPointers = [];
  rects.forEach((rect, i, arr) => {
    let current = {x: 0, y: Math.max(...result.map(i => i.y + i.h), 0)};
    for (let j = 0; j < insertPointers.length; j++) {
      const p = insertPointers[j];
      const everyOutside = result.every(r => areRectanglesNotOverlapping({x: p.x, y: p.y, w: rect.w, h: rect.h}, r));
      if (everyOutside && p.x + rect.w <= wrapWidth) {
        current = p;
        insertPointers.splice(j, 1);
        break;
      }
    }
    const topRight = {x: current.x + rect.w, y: current.y}
    const bottomLeft = {x: current.x, y: current.y + rect.h}
    insertPointers.push(topRight, bottomLeft)
    insertPointers.sort((a, b) => (a.y - b.y) || (a.x - b.x))
    result.push({x: current.x, y: current.y, w: rect.w, h: rect.h, rect})
  })
  return result;
}

function areRectanglesNotOverlapping(rect1, rect2) {
  return rect1.x + rect1.w <= rect2.x ||
    rect1.x >= rect2.x + rect2.w ||
    rect1.y + rect1.h <= rect2.y ||
    rect1.y >= rect2.y + rect2.h;
}

function pointerEnterRect(pointer: { x: number, y: number }, rect: Rect, enterRate = .2) {
  const hor = Math.min(rect.width * enterRate, 60);
  const ver = Math.min(rect.height * enterRate, 30);
  return (pointer.x > rect.left + hor && pointer.x < rect.left + rect.width - hor
    && pointer.y > rect.top && pointer.y < rect.top + rect.height)
    || (pointer.x > rect.left && pointer.x < rect.left + rect.width
      && pointer.y > rect.top + ver && pointer.y < rect.top + rect.height - ver)
}
