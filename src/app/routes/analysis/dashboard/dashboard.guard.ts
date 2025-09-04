import { Injectable } from '@angular/core';
import {CanActivate, ActivatedRouteSnapshot, RouterStateSnapshot, UrlTree, Router} from '@angular/router';
import {Observable, of} from 'rxjs';
import {TrackServerReqService} from "../../../core/services/track-server-req.service";
import {map} from "rxjs/operators";

@Injectable({
  providedIn: 'root'
})
export class DashboardGuard implements CanActivate {
  constructor(
    private router: Router,
    private tsr: TrackServerReqService,
  ) {
  }
  canActivate(
    next: ActivatedRouteSnapshot,
    state: RouterStateSnapshot): Observable<boolean | UrlTree> | Promise<boolean | UrlTree> | boolean | UrlTree {
    const id = next.params.id;
    if (location.host.endsWith('wemomo.com') && !location.pathname.startsWith('/dashboard')) {
      return this.router.createUrlTree([`dashboard`, id], {queryParamsHandling: "merge"})
    }
    return id && this.tsr.currentApp ? true : this.tsr.getAppList().pipe(map(list => {
      const app = list.find(i => i.projectScheme === id.split('-')[0]);
      if (app) {
        this.tsr.changeCurrentApp(app.projectId, true);
        return true;
      } else {
        return this.router.createUrlTree(['/error'])
      }
    }))
  }

}
