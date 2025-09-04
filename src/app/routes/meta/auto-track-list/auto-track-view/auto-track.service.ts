import {Injectable, OnDestroy} from '@angular/core';
import {TrackServerReqService} from "../../../../core/services/track-server-req.service";
import {trackPolling} from "../../../../shared/utils/polling";
import {BehaviorSubject, Observable, Subscription, throwError} from "rxjs";
import {
  ClientSource, DeviceAutoTrackObject,
  DeviceAutoTrackSnapshot,
  ElementEvent,
  EventSource,
  PageEvent, TrackEventFormValue
} from "../../../../interface/track-meta";
import {mergeMap, tap} from "rxjs/operators";

@Injectable()
export class AutoTrackService implements OnDestroy {

  private curPageId: string;
  private snapshotData: DeviceAutoTrackSnapshot;
  private curElement: DeviceAutoTrackObject;
  private polling = false;
  private pollingSub: Subscription;
  private curPage = new BehaviorSubject<PageEvent | null>(null);
  private curElements = new BehaviorSubject<ElementEvent[]>([]);
  private curSnapshot = new BehaviorSubject<DeviceAutoTrackSnapshot>(null)

  constructor(
    private tsr: TrackServerReqService
  ) {
  }

  ngOnDestroy() {
    this.stopPolling();
  }

  get selectedElementId() {
    return this.curElement?.element_id;
  }

  get inPolling() {
    return this.polling
  }

  get page() {
    return this.curPage.asObservable();
  }

  get elements() {
    return this.curElements.asObservable();
  }

  get snapshot() {
    return this.curSnapshot.asObservable()
  }

  changeElement(el: DeviceAutoTrackObject) {
    return this.curElement = el;
  }

  startPolling() {
    this.pollingSub?.unsubscribe();
    this.polling = true;
    this.pollingSub = trackPolling(() => this.tsr.autoTrackQuery())
      .subscribe(
      res => {
        if (!res) {
          this.curPageId = null;
          this.curPage.next(null);
          this.curElements.next([]);
          return;
        }
        if (res?.pageId && res.pageId !== this.curPageId) {
          this.curPageId = res.pageId;
          this.updateCurrentTrackEvents().subscribe();
        }
        this.curSnapshot.next(this.snapshotData = res);
      },
      error => {
        console.error(error);
      }
    )
  }

  updateCurrentTrackEvents() {
    return this.getCurrentElementsInfo().pipe(tap(v => {
      const els = [];
      let p: PageEvent;
      v.forEach(item => {
        if (item.eventSource === EventSource.Page) {
          p = item as PageEvent;
        } else {
          els.push(item)
        }
      })
      this.curPage.next(p);
      this.curElements.next(els);
    }, err => {
      this.curPage.next(null);
      this.curElements.next([]);
    }))
  }

  stopPolling() {
    this.polling = false;
    this.pollingSub?.unsubscribe();
  }

  getCurrentElementsInfo(elementId?: string) {
    return this.tsr.getTrackEvents(this.curPageId, elementId)
  }

  saveTrackEvent(ev: TrackEventFormValue) {
    return this.renderMarkedImage().pipe(
      mergeMap(file => this.tsr.uploadImage(file)),
      mergeMap(imgUrl => this.tsr.postTrackEvent({...ev, imgUrl})),
      mergeMap(() => this.updateCurrentTrackEvents())
    )
  }

  renderMarkedImage(): Observable<File> {
    if (!this.snapshotData) {
      return throwError('快照不存在');
    }
    return new Observable(subscriber => {
      const {width, height, screenshot} = this.snapshotData;
      const cvs = document.createElement('canvas');
      cvs.width = +width;
      cvs.height = +height;
      cvs.style.width = width + 'px';
      cvs.style.height = height + 'px';
      const ctx = cvs.getContext('2d');
      const image = new Image();
      image.src = `data:image/png;base64,${screenshot}`
      image.onload = () => {
        ctx.drawImage(image, 0, 0, +width, +height);
        ctx.lineWidth = 4;
        ctx.strokeStyle = '#ff0000'
        if (this.curElement) {
          ctx.strokeRect(this.curElement.left, this.curElement.top, this.curElement.width, this.curElement.height);
        }
        setTimeout(() => {
          cvs.toBlob((blob) => {
            // window.open(URL.createObjectURL(blob));
            const now = Date.now();
            subscriber.next(new File([blob], now + '.png', {lastModified: now}));
            subscriber.complete();
          }, 'image/png')
        })
      }
    })
  }
}
