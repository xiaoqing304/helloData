import {ChangeDetectionStrategy, Component, Input, OnInit, QueryList, ViewChildren} from '@angular/core';
import {InputBoolean, NzTooltipDirective} from "ng-zorro-antd";
import {NavigationEnd, NavigationStart, Router} from "@angular/router";
import {filter} from "rxjs/operators";

@Component({
  selector: 'app-icon-buttons',
  templateUrl: './icon-buttons.component.html',
  styleUrls: ['./icon-buttons.component.less']
})
export class IconButtonsComponent<T> implements OnInit {

  @Input() buttons: {icon: string, title: string, confirm?: string, handler: Function}[] = []
  @Input() @InputBoolean() disabledEllipsis: boolean;
  @Input() showCountWhenEllipsis = 1;
  @Input() handlerParam: T;

  @ViewChildren(NzTooltipDirective) toolTips: QueryList<NzTooltipDirective>
  constructor(
    private router: Router
  ) { }

  get needEllipsis() {
    return this.buttons.length > 2 && !this.disabledEllipsis && window.innerWidth <= 1440;
  }
  ngOnInit(): void {
    this.router.events.pipe(
      filter(x => x instanceof NavigationStart)
    ).subscribe(v => {
      this.toolTips.toArray().forEach(v => {
        v.hide();
      })
    })
  }

  clickCellButton(item) {
    item.handler && item.handler(this.handlerParam);
  }

}
