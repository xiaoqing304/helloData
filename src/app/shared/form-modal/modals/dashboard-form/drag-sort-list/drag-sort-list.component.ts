import {
  ChangeDetectionStrategy, ChangeDetectorRef,
  Component,
  EventEmitter,
  forwardRef,
  Input,
  OnInit,
  Output,
  TemplateRef
} from '@angular/core';
import {CdkDragDrop, moveItemInArray} from '@angular/cdk/drag-drop';
import {NG_VALUE_ACCESSOR} from "@angular/forms";

@Component({
  changeDetection: ChangeDetectionStrategy.OnPush,
  selector: 'app-drag-sort-list',
  templateUrl: './drag-sort-list.component.html',
  styleUrls: ['./drag-sort-list.component.less'],
  providers: [
    {
      provide: NG_VALUE_ACCESSOR,
      useExisting: forwardRef(() => DragSortListComponent),
      multi: true
    }
  ]
})
export class DragSortListComponent<T> implements OnInit {

  list: T[] = [];
  @Input() itemRef: TemplateRef<any>;
  @Input() trackBy = (item, index) => index;
  @Output() clickEdit = new EventEmitter<T>();
  @Output() clickClose = new EventEmitter<T>();
  constructor(
    private changeDetectorRef: ChangeDetectorRef
  ) { }

  onChange = (value: T[]) => {}
  onTouched = () => {}

  writeValue(v: T[]): void {
    this.list = v || [];
    this.changeDetectorRef.detectChanges();
  }

  registerOnChange(fn: (value: T[]) => void): void {
    this.onChange = fn;
  }

  registerOnTouched(fn: () => void): void {
    this.onTouched = fn;
  }

  ngOnInit(): void {
  }

  drop(event: CdkDragDrop<T[]>) {
    moveItemInArray(this.list, event.previousIndex, event.currentIndex);
    this.onChange(this.list);
  }

  onEdit(item: T) {
    this.clickEdit.emit(item)
  }
  onClose(item: T) {
    this.clickClose.emit(item)
    this.list.splice(this.list.indexOf(item), 1);
    this.onChange(this.list);
  }
}
