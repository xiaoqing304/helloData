import base64 from "base64-js";
export function getCookie(c_name: string): string {
  if (document.cookie.length > 0) {
    let c_start = document.cookie.indexOf(c_name + "=");
    if (c_start != -1) {
      c_start = c_start + c_name.length + 1;
      let c_end = document.cookie.indexOf(";", c_start);
      if (c_end == -1) c_end = document.cookie.length;
      return unescape(document.cookie.substring(c_start, c_end));
    }
  }
  return "";
}

export function setCookie(name: string,value: string, days?: number) {
  var expires = "";
  if (days) {
    var date = new Date();
    date.setTime(date.getTime() + (days*24*60*60*1000));
    expires = "; expires=" + date.toUTCString();
  }
  document.cookie = name + "=" + (value || "")  + expires + "; path=/";
}

export const getUrlQuery = (key: string, url: string) => {
  const reg = new RegExp('(^|\\?|&)' + key + '=([^&]*)(&|$)', 'i');
  const r = url.match(reg);
  if (r != null) {
    return decodeURIComponent(r[2]);
  }
  return null;
};

export const setUrlQuery = (key: string, value: string | number, url = location.href) => {
  const urlI = new URL(url);
  const params = new URLSearchParams(urlI.search)
  params.set(key, encodeURIComponent(value))
  return urlI.origin + urlI.pathname + '?' + params.toString();
}

export function toBase64(v: any): string {
  const str = JSON.stringify(v);
  const encoder = new TextEncoder();
  const byteArr8 = encoder.encode(str);
  return base64.fromByteArray(byteArr8);
}

export function decodeBase64(v: string): any {
  const byteArr = base64.toByteArray(v)
  const decoder = new TextDecoder();
  const str = decoder.decode(byteArr);
  return JSON.parse(str);
}


export function inScreenshot() {
  return !!(getCookie('showLabel') && getCookie('mobile-view') && getCookie('ENV_IDC'))
}
