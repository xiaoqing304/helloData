import {Component, EventEmitter, Input, OnInit, Output, TemplateRef} from '@angular/core';
import {CdkDragDrop, moveItemInArray} from '@angular/cdk/drag-drop';

@Component({
  selector: 'app-drag-tab',
  templateUrl: './drag-tab.component.html',
  styleUrls: ['./drag-tab.component.css']
})
export class DragTabComponent implements OnInit {

  @Input() tabList: any[]
  @Input() current: any
  @Input() allowClose: boolean = true
  @Input() titleTemplate: TemplateRef<any>
  @Output() dragChange = new EventEmitter<any[]>()
  @Output() currentChange = new EventEmitter<number>()
  constructor() {}

  ngOnInit() {
    if (!this.current) this.current = this.tabList[0]
  }

  drop(event: CdkDragDrop<string[]>) {
    const dataList = this.tabList
    moveItemInArray(dataList, event.previousIndex, event.currentIndex);
    this.dragChange.emit(dataList)
  }
  clickHandler (tab) {
    this.current = tab
    this.currentChange.emit(tab)
  }
}
