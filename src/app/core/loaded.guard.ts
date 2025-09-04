import {Injectable} from '@angular/core';
import {CanActivate, ActivatedRouteSnapshot, RouterStateSnapshot, UrlTree, Router} from '@angular/router';
import {Observable, of} from 'rxjs';
import {TrackServerReqService} from "./services/track-server-req.service";
import {CommonService} from "./services/common.service";
import {catchError, map, mergeMap} from "rxjs/operators";

@Injectable({
  providedIn: 'root'
})
export class LoadedGuard implements CanActivate {
  constructor(
    private router: Router,
    private tsr: TrackServerReqService,
    private common: CommonService
  ) {
  }

  canActivate(
    next: ActivatedRouteSnapshot,
    state: RouterStateSnapshot): Observable<boolean | UrlTree> | Promise<boolean | UrlTree> | boolean | UrlTree {
    return this.tsr.initialComplete()
      .pipe(mergeMap(v => this.common.hasUserInfo()))
      .pipe(mergeMap(v => this.tsr.getAppList().pipe(map(i => !i?.length ? this.router.createUrlTree(['/home']) : v))))
      .pipe(catchError(e => of(this.router.createUrlTree(['/error']))));
  }

}
