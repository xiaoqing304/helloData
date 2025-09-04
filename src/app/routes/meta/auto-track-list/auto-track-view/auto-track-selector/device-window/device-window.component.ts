import {
  AfterViewInit,
  Component,
  ElementRef,
  EventEmitter,
  Input,
  OnChanges,
  Output,
  SimpleChanges,
  ViewChild
} from '@angular/core';
import {
  ClientSource,
  DeviceAutoTrackObject,
  DeviceAutoTrackSnapshot,
  ElementEvent,
  EventSource,
  PageEvent
} from "../../../../../../interface/track-meta";
import {AutoTrackService} from "../../auto-track.service";
import {swapEnumKV} from "../../../../../../shared/utils/dictionary";

@Component({
  selector: 'app-device-window',
  templateUrl: './device-window.component.html',
  styleUrls: ['./device-window.component.less']
})
export class DeviceWindowComponent implements AfterViewInit, OnChanges {

  readonly minWidth = 200;
  snapshotStyle: any = {};
  showTrackedElement = true;
  infoText = ''
  @Input() snapshot: DeviceAutoTrackSnapshot;
  @Input() page: PageEvent;
  @Input() elements: ElementEvent[] = [];

  @ViewChild('frame', {static: false}) frameRef: ElementRef;
  @Output() selectChange = new EventEmitter<{type: EventSource}>()
  constructor(
    private autoTrackService: AutoTrackService,
  ) { }

  ngAfterViewInit() {
    setTimeout(() => {
      this.updateSnapshot();
    })
  }
  ngOnChanges(changes: SimpleChanges) {
    if (changes.hasOwnProperty('snapshot')) {
      this.updateSnapshot();
    }
  }

  get selectedId() {
    return this.autoTrackService.selectedElementId;
  }

  get inPolling() {
    return this.autoTrackService.inPolling
  }

  stop() {
    this.autoTrackService.stopPolling();
  }

  start() {
    this.autoTrackService.startPolling();
  }

  select(el: DeviceAutoTrackObject) {
    if (!this.page) {
      this.selectPage();
      return
    }
    this.stop();
    this.autoTrackService.changeElement(el);
    this.selectChange.next({type: EventSource.Element});
  }

  selectPage() {
    if (!this.page) {
      this.selectChange.next({type: EventSource.Page});
      this.stop();
    }
  }

  existedEvent(el: DeviceAutoTrackObject) {
    return this.showTrackedElement && this.elements.some(i => i.elementId === el.element_id);
  }

  updateSnapshot() {
    if (!this.snapshot || !this.frameRef?.nativeElement) {
      return
    }
    const {width, height} = this.frameRef.nativeElement.getBoundingClientRect();
    const wh = +this.snapshot.width / +this.snapshot.height;
    const vWH = (width - 40) / (height - 40);
    let w: number;
    if (vWH < wh) {
      w = width - 40;
    } else {
      w = (height - 40) * wh;
    }
    if (w < this.minWidth) {
      w = this.minWidth;
    }
    const scale = w / +this.snapshot.width;

    this.infoText = `设备类型：${swapEnumKV(ClientSource)[this.snapshot.clientSource]}`;
    this.snapshotStyle = {
      width: this.snapshot.width + 'px',
      height: this.snapshot.height + 'px',
      'background-image': `url(data:image/png;base64,${this.snapshot.screenshot})`,
      'background-repeat': 'no-repeat',
      'background-size': '100% 100%',
      position: 'absolute',
      top: '10px',
      left: '50%',
      transform: `scale(${scale}) translateX(-50%) `,
      "transform-origin": 'left top',
      "font-size": +this.snapshot.width / 26 + 'px'
    }
  }

  elementStyle(el: DeviceAutoTrackObject) {
    return {
      width: el?.width + 'px',
      height: el?.height + 'px',
      left: el?.left + 'px',
      top: el?.top + 'px',
    }
  }

}
