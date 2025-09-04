import { Injectable } from '@angular/core';
import {Subject} from "rxjs";
import {DragEvent} from "./interface";

@Injectable({
  providedIn: 'root'
})
export class DragDropService {

  private dragStart$ = new Subject<DragEvent>();
  private dragEnd$ = new Subject<DragEvent>();
  private dragMove$ = new Subject<DragEvent>();
  onDragStart = this.dragStart$.asObservable();
  onDragEnd = this.dragEnd$.asObservable();
  onDragMove = this.dragMove$.asObservable();
  onDrag = false;

  constructor() { }

  dragStart(event: DragEvent) {
    this.dragStart$.next(event);
    this.onDrag = true;
  }

  dragEnd(event: DragEvent) {
    this.dragEnd$.next(event);
    this.onDrag = false;
  }

  dragMove(event: DragEvent) {
    this.dragMove$.next(event);
  }

}
