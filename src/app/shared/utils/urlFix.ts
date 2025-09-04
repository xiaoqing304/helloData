import {environment} from "../../../environments/environment";

export function urlFix(url: string): string {
  if (/^\/assets/.test(url)) {
    // 请求前端资源直接返回  地图json等
    return url;
  }
  if (!/(argosdata)|(actuator)|(javapoints)/.test(url)) {
    // 非tsp、argosdata等外部接口加Thor前缀
    url = environment.SERVER_URL + url;
  }

  if (url.startsWith('/argosdata')) {
    url = environment.ARGOS_BASE + url;
  } else if (!/^(https?\:\/\/)/.test(url)) {
    // 非http开头的请求都指向后端地址
    if (!url.includes('javapoints')) {
      // 原先Thor的接口都加前缀由元数据后端转发到Thor后端
      url = '/javapoints/thor' + url;
    }
    // 元数据后端地址
    url = environment.BE_URL + url;
  }
  return url;
}
