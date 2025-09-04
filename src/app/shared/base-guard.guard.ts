import { Injectable } from '@angular/core';
import {
  CanActivate,
  ActivatedRouteSnapshot,
  RouterStateSnapshot,
  UrlTree,
  CanDeactivate,
  Router
} from '@angular/router';
import {Observable, of} from 'rxjs';
import {CommonService} from "../core/services/common.service";
import {catchError, map, tap} from "rxjs/operators";
import {SettingsService} from "../core/services/settings.service";

@Injectable({
  providedIn: 'root'
})
export class BaseGuardGuard implements CanActivate, CanDeactivate<any> {
  constructor(
    private router: Router,
    private configService: SettingsService,
    private commonService: CommonService
  ) {
  }
  canActivate(
    next: ActivatedRouteSnapshot,
    state: RouterStateSnapshot): Observable<boolean | UrlTree> | Promise<boolean | UrlTree> | boolean | UrlTree {
    return this.commonService.hasUserInfo()
      .pipe(
        map(userInfo => this.configService.isDisabledRoute(state.url) ? this.router.createUrlTree(['/']) : true),
        catchError(e => of(this.router.createUrlTree(['/error'])))
      );
  }

  canDeactivate(component: any, currentRoute: ActivatedRouteSnapshot, currentState: RouterStateSnapshot, nextState?: RouterStateSnapshot): Observable<boolean | UrlTree> | Promise<boolean | UrlTree> | boolean | UrlTree {
    return component.canDeactivate ? component.canDeactivate() : true;
  }

}
