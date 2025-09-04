import {Component, Input, OnInit} from '@angular/core';

@Component({
  selector: 'app-text-run-result',
  templateUrl: './text-run-result.component.html',
  styleUrls: ['./text-run-result.component.less']
})
export class TextRunResultComponent implements OnInit {

  @Input() res: any;
  constructor() { }

  ngOnInit(): void {
  }

  get isStr() {
    return !this.res || typeof this.res === "string";
  }
}
