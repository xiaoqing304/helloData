import {Component, Input, OnInit, TemplateRef, ViewChild} from '@angular/core';
import {InputBoolean} from "@delon/util";
import {VirtualListSelectService} from "../virtual-list-select.service";

@Component({
  selector: 'virtual-option',
  templateUrl: './virtual-option.component.html',
  styleUrls: ['./virtual-option.component.css'],
})
export class VirtualOptionComponent implements OnInit {

  @ViewChild(TemplateRef) template: TemplateRef<void>;
  @Input() nzLabel: string;
  @Input() nzValue: any;
  @Input() nzHide: boolean;
  @Input() nzDisabled: boolean;
  @Input() @InputBoolean() nzCustomContent: boolean;
  constructor(
    private selectService: VirtualListSelectService
  ) { }

  ngOnInit() {
  }

  clickHandler () {
    if (this.nzDisabled) return
    this.selectService.onSelect(this.nzValue, this.nzLabel)
  }

  get isSelected () {
    return this.selectService.isSelected(this.nzValue)
  }
}
