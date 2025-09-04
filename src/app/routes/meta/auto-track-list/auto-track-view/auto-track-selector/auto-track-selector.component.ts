import {ChangeDetectorRef, Component, Input, OnInit, ViewChild} from '@angular/core';
import {
  DeviceAutoTrackSnapshot,
  ElementEvent,
  EventFrom,
  EventSource,
  EventType,
  PageEvent,
  ITrackEvent, TrackEventFormValue
} from "../../../../../interface/track-meta";
import {Router} from "@angular/router";
import {AutoTrackService} from "../auto-track.service";
import {NzNotificationService} from "ng-zorro-antd";
import {catchError, filter, map, mergeMap} from "rxjs/operators";
import {of} from "rxjs";
import {AutoTrackFormComponent} from "./auto-track-form/auto-track-form.component";
import {TrackServerReqService} from "../../../../../core/services/track-server-req.service";

@Component({
  selector: 'app-auto-track-selector',
  templateUrl: './auto-track-selector.component.html',
  styleUrls: ['./auto-track-selector.component.less']
})
export class AutoTrackSelectorComponent implements OnInit {

  eventInfo: TrackEventFormValue;
  formStatus: { valid: boolean, dirty: boolean };
  @Input() snapshot: DeviceAutoTrackSnapshot;
  @Input() page: PageEvent;
  @Input() elements: ElementEvent[] = [];

  @ViewChild(AutoTrackFormComponent, {static: false}) formComp: AutoTrackFormComponent

  constructor(
    private router: Router,
    private cdr: ChangeDetectorRef,
    private reqService: TrackServerReqService,
    private autoTrackService: AutoTrackService,
    private nzNotificationService: NzNotificationService
  ) {
  }

  ngOnInit(): void {
  }

  onSelect(ev: { type: EventSource }) {
    this.formStatus = null;
    if (ev.type === EventSource.Page) {
      this.nzNotificationService.info('请先定义页面，再定义元素', '')
      this.editPage();
    } else {
      const elementId = this.autoTrackService.selectedElementId;
      this.autoTrackService.getCurrentElementsInfo(elementId)
        .pipe(map((eventInfoList = []) => eventInfoList[0]), catchError(v => of(null)))
        .subscribe((trackEvent: ITrackEvent | null) => {
          this.eventInfo = {
            pageId: this.snapshot.pageId,
            elementId,
            eventFrom: EventFrom.Circle,
            eventSource: ev.type,
            clientSource: this.snapshot.clientSource,
            eventType: EventType.MC,
            ...trackEvent,
            labelId: trackEvent?.label?.map(i => i.labelId) || this.page?.label?.map(i => i.labelId) || []
          }
        })
    }
  }

  stop() {
    this.autoTrackService.stopPolling();
    this.router.navigate(['/meta/auto-track'])
  }

  editPage() {
    this.autoTrackService.stopPolling();
    this.autoTrackService.changeElement(null);
    this.eventInfo = {
      pageId: this.snapshot.pageId,
      elementId: this.snapshot.pageId,
      eventType: EventType.PV,
      eventSource: EventSource.Page,
      eventFrom: EventFrom.Circle,
      clientSource: this.snapshot.clientSource,
      ...this.page,
      labelId: this.page?.label?.map(i => i.labelId) || []
    }
  }

  save() {
    this.formComp.validateForm()
      .pipe(
        filter(v => v),
        mergeMap(v => this.autoTrackService.saveTrackEvent(this.formComp.getFormValues()))
      ).subscribe(v => {
      this.autoTrackService.changeElement(null);
      this.eventInfo = null;
      this.nzNotificationService.success('保存成功', '')
      setTimeout(() => this.cdr.detectChanges());
      this.autoTrackService.startPolling();
    }, error => {
      console.error(error)
      this.nzNotificationService.error('操作失败', error?.toString())
    })
  }
}
