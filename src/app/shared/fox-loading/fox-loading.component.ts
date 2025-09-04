import {Component, Input, OnInit} from '@angular/core';
import {InputBoolean} from "ng-zorro-antd";

@Component({
  selector: 'app-fox-loading',
  templateUrl: './fox-loading.component.html',
  styleUrls: ['./fox-loading.component.less']
})
export class FoxLoadingComponent implements OnInit {

  @Input() @InputBoolean() nzSpinning = true;
  @Input() nzDelay: number;
  @Input() animationInterval: number = 5
  constructor() { }

  ngOnInit(): void {
  }

}
