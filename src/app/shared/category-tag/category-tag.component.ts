import {Component, Input, OnInit} from '@angular/core';
import {getCategoryColor} from "../utils/color";
import {InputBoolean} from "ng-zorro-antd";

@Component({
  selector: 'app-category-tag',
  templateUrl: './category-tag.component.html',
  styleUrls: ['./category-tag.component.less']
})
export class CategoryTagComponent implements OnInit {

  @Input() cate: string;
  @Input() @InputBoolean() point: boolean = false;
  constructor() { }


  get color() {
    return getCategoryColor(this.cate)
  }

  ngOnInit(): void {
  }

}
