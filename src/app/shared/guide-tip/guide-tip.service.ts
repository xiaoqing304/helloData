import {Injectable} from '@angular/core';
import {cfg} from './config'
import {GuideTipGroup} from "./base";
import {NavigationEnd, Router} from "@angular/router";
import {filter} from "rxjs/operators";
import {GuideTipDirective} from "./guide-tip.directive";

@Injectable({
  providedIn: 'root'
})
export class GuideTipService {

  tipGroups: GuideTipGroup[] = [];
  constructor(
    private router: Router
  ) {
    this.initGuideTip();
  }

  initGuideTip () {
    this.tipGroups.push(new GuideTipGroup(cfg))
  }

  registerDirectiveInstance(groupKey: string, tipKey: string, instance: GuideTipDirective) {
    console.log(groupKey, tipKey);
    const {tip} = this.getTip(groupKey, tipKey);
    tip && tip.registerDirectiveInstance(instance);
    setTimeout(() => tip.show())
  }

  unloadDirectiveInstance(groupKey: string, tipKey: string, instance: GuideTipDirective) {
    const {tip} = this.getTip(groupKey, tipKey);
    tip && tip.unloadDirectiveInstance(instance);
  }

  getTip (groupKey: string, tipKey: string) {
    const group = this.tipGroups.find(i => i.groupKey === groupKey);
    const tip = group && group.tips.find(i => i.guideKey === tipKey);
    return {group, tip}
  }

  showTip (groupKey: string, tipKey: string) {
    const {tip} = this.getTip(groupKey, tipKey)
    tip.show()
  }



}
