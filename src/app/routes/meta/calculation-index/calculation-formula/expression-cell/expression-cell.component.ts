import {Component, EventEmitter, Input, OnInit, Output, TemplateRef} from '@angular/core';
import {ExpressionCell, numToLetter} from "../../../../../shared/utils/experssion";
import {FormGroup} from "@angular/forms";
import {TrackServerReqService} from "../../../../../core/services/track-server-req.service";
import {CdkDragDrop, moveItemInArray} from "@angular/cdk/drag-drop";

@Component({
  selector: 'app-expression-cell',
  templateUrl: './expression-cell.component.html',
  styleUrls: ['./expression-cell.component.less']
})
export class ExpressionCellComponent implements OnInit {

  @Input() dragHandle: TemplateRef<any>;
  @Input() cell: ExpressionCell;

  @Output() onDrop = new EventEmitter()
  @Output() onDeleteGroup = new EventEmitter<ExpressionCell>()
  @Output() onChangeOperator = new EventEmitter<{cell: ExpressionCell, value: string}>();
  get tableId () {
    return this.tsr.currentApp.factTableId;
  }
  constructor(
    private tsr: TrackServerReqService
  ) { }

  ngOnInit(): void {
  }

  numToLetter = numToLetter


  drop(event: CdkDragDrop<any[]>) {
    moveItemInArray(this.cell.children, event.previousIndex, event.currentIndex);
    this.onDrop.emit({cell: this.cell, event})
  }

  opChange(ev) {
    this.cell.str = ev;
    this.onChangeOperator.emit({cell: this.cell, value: ev})
  }

  onDelete(child: ExpressionCell) {
    console.log('OnDelete', child, this.cell)
    const idx = this.cell.children.indexOf(child);
    if (idx >= 0) {
      this.cell.children.splice(idx + (idx > 0 ? -1 : 0), 2)
    }
    this.onDeleteGroup.emit(child);
    if (idx >= 0 && !this.cell.children.length) {
      this.onDeleteGroup.emit(this.cell)
    }
  }
}
