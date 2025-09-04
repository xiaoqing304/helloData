import { NgModule } from '@angular/core';
import { CommonModule } from '@angular/common';
import {VirtualListSelectComponent} from "./virtual-list-select.component";
import {VirtualOptionComponent} from "./virtual-option/virtual-option.component";
import {FormsModule} from "@angular/forms";
import {NgZorroAntdModule} from "ng-zorro-antd";
import {ScrollingModule} from "@angular/cdk/scrolling";

@NgModule({
  declarations: [
    VirtualListSelectComponent,
    VirtualOptionComponent
  ],
  imports: [
    CommonModule,
    FormsModule,
    NgZorroAntdModule,
    ScrollingModule
  ],
  exports: [
    VirtualListSelectComponent,
    VirtualOptionComponent
  ]
})
export class VirtualListSelectModule { }
