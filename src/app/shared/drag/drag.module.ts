import { NgModule } from '@angular/core';
import { CommonModule } from '@angular/common';
import { DragDirective } from './drag.directive';
import { DropDirective } from './drop.directive';
import { DragControllerDirective } from './drag-controller.directive';
import { CustomClickDirective } from './custom-click.directive';



@NgModule({
  declarations: [DragDirective, DropDirective, DragControllerDirective, CustomClickDirective],
  imports: [
    CommonModule
  ],
  exports: [
    DragDirective, DropDirective, DragControllerDirective, CustomClickDirective
  ]
})
export class DragModule { }
