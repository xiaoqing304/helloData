import {ActivatedRouteSnapshot, DetachedRouteHandle, Router, RouteReuseStrategy} from "@angular/router";

export class AppReuseStrategy implements RouteReuseStrategy {
  public static handlers: { [key: string]: DetachedRouteHandle } = {};

  shouldDetach(route: ActivatedRouteSnapshot): boolean {
    if (!route.data.keep) {
      return false;
    }
    return true;
  }

  store(route: ActivatedRouteSnapshot, handle: DetachedRouteHandle): void {
    AppReuseStrategy.handlers[this.getRouteUrl(route)] = handle;
  }

  shouldAttach(route: ActivatedRouteSnapshot): boolean {
    return !route.routeConfig.children && !route.routeConfig.loadChildren &&
      !!AppReuseStrategy.handlers[this.getRouteUrl(route)];
  }

  retrieve(route: ActivatedRouteSnapshot): DetachedRouteHandle {
    if (route.routeConfig.children || route.routeConfig.loadChildren || !AppReuseStrategy.handlers[this.getRouteUrl(route)]) {
      return null;
    }
    return AppReuseStrategy.handlers[this.getRouteUrl(route)];
  }

  shouldReuseRoute(future: ActivatedRouteSnapshot, curr: ActivatedRouteSnapshot): boolean {
    return future.routeConfig === curr.routeConfig && JSON.stringify(future.params) === JSON.stringify(curr.params);
  }

  getRouteUrl(route: ActivatedRouteSnapshot) {
    return route['_routerState'].url.replace(/\//g, '_');
  }

  // 清除单个路由缓存
  public static deleteRouteSnapshot(path: string): void {
    if (typeof path !== 'string') return;
    const name = path.replace(/\//g, '_');
    if (AppReuseStrategy.handlers[name]) {
      delete AppReuseStrategy.handlers[name];
    }
  }
  // 清除全部路由缓存
  public static clear(): void {
    for (let key in AppReuseStrategy.handlers) {
      delete AppReuseStrategy.handlers[key];
    }
  }
}
