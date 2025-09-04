import { NgModule } from '@angular/core';
import { CommonModule } from '@angular/common';
import { TtChartComponent } from './tt-chart.component';



@NgModule({
  declarations: [TtChartComponent],
  imports: [
    CommonModule
  ],
  exports: [
    TtChartComponent
  ]
})
export class TtChartModule { }
