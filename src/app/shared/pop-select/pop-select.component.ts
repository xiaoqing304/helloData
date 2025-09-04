import {Component, EventEmitter, HostBinding, Input, OnInit, Output, TemplateRef} from '@angular/core';
import {tableFieldCompareWith} from "../utils/form";
import {InputBoolean} from "ng-zorro-antd";
import {TTOption} from "../tt-cascader/interface";
import {DeviceService} from "../../core/services/device.service";
import {getMobileColStyle} from "../utils/styleConfig";

@Component({
  selector: 'app-pop-select',
  templateUrl: './pop-select.component.html',
  styleUrls: ['./pop-select.component.less']
})
export class PopSelectComponent implements OnInit {

  mobileColStyles = {...getMobileColStyle()[0], flex: 1};
  @Input() @InputBoolean() allowRepeat: boolean;
  @Input() @InputBoolean() multiple: boolean;
  @Input() @InputBoolean() disabled: boolean;
  @Input() @InputBoolean() loading: boolean;
  @Input() @InputBoolean() showHoverExtends: boolean;
  @Input() @InputBoolean() hideRefresh: boolean;
  @Input() showSelectedHoverExtends: boolean = false;
  @Input() maxCount: number = Infinity;

  @Input() options: TTOption[] = [];
  @Input() allowChecked: (a: any) => boolean = () => true;
  @Input() compareWith: (a: any, b: any) => boolean = (a, b) => a === b;

  @Input() columnStyles: Record<string, any> = {width: '300px', height: '300px'};
  @Input() hoverExtendWrapStyles: Record<string, any>;
  @Input() placeholder: string = '搜索';
  @Input() hoverDelay: number;
  @Input() matchProperties: string[];
  @Input() searchOptionTemplate: TemplateRef<any>;
  @Input() optionTemplate: TemplateRef<any>;
  @Input() evExRef: TemplateRef<any>;
  @Input() headerRef: TemplateRef<any>;
  searchText = ''

  @Output() itemHoverChange = new EventEmitter<any>()
  @Output() onClickRefresh = new EventEmitter<any>()
  @Output() onChange = new EventEmitter<any>()

  @Input() value: any[][] = [];
  @HostBinding('class.is-mobile') get isMobile () {
    return this.deviceService.isMobile
  }
  constructor(
    private deviceService: DeviceService,
  ) { }

  ngOnInit(): void {
  }

}
