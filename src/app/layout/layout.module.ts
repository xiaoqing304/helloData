import { NgModule } from '@angular/core';
import { SharedModule } from '../shared/shared.module';
import { LayoutComponent } from './layout.component';
import { DragDropModule } from '@angular/cdk/drag-drop';
import { MenuLayoutComponent } from './menu-layout/menu-layout.component';
import { CommonLayoutComponent } from './common-layout/common-layout.component';
import { MenuListComponent } from './common-layout/menu-list/menu-list.component';

@NgModule({
  imports: [SharedModule, DragDropModule],
  declarations: [LayoutComponent, MenuLayoutComponent, CommonLayoutComponent, MenuListComponent],
  exports: [LayoutComponent, MenuLayoutComponent, CommonLayoutComponent]
})
export class LayoutModule { }
