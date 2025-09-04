import {
  ChangeDetectionStrategy,
  ChangeDetectorRef,
  Component,
  EventEmitter,
  Input,
  OnDestroy,
  OnInit,
  Output
} from '@angular/core';
import {Tab} from "../../../../core/services/explore.service";

@Component({
  selector: 'app-tab-title-edit',
  templateUrl: './tab-title-edit.component.html',
  styleUrls: ['./tab-title-edit.component.css']
})
export class TabTitleEditComponent implements OnInit, OnDestroy {

  @Input() tab: { title: string };
  @Input() idx: number;
  @Input() totalLength: number;
  @Output() titleChange = new EventEmitter();
  @Output() copyTab = new EventEmitter();
  @Output() closeTab = new EventEmitter();
  @Output() closeOthers = new EventEmitter();
  @Output() closeAllToLeft = new EventEmitter();
  @Output() closeAllToRight = new EventEmitter();
  hideEdit = true;
  constructor() { }

  ngOnInit(): void {
    window.addEventListener('click', this.clickWindow)
  }
  ngOnDestroy() {
    window.removeEventListener('click', this.clickWindow)
  }
  clickWindow = () => {
    if (!this.hideEdit) {
      this.hideEdit = true
    }
  }

  titleChangeHandler (ev) {
    this.hideEdit = true;
    this.titleChange.emit(ev)
  }

  edit() {
    this.hideEdit = false;
  }

  copyTabHandler() {
    this.copyTab.emit()
  }

  closeTabHandler() {
    this.closeTab.emit()
  }
  closeOthersHandler() {
    this.closeOthers.emit()
  }
  closeAllToLeftHandler() {
    this.closeAllToLeft.emit()
  }
  closeAllToRightHandler() {
    this.closeAllToRight.emit()
  }

}
