import {Injectable} from '@angular/core';
import {HttpClient} from "@angular/common/http";
import {en_US, NzI18nService, zh_CN} from 'ng-zorro-antd/i18n';
import zh from '../../../assets/local/zh.json';
import en from '../../../assets/local/en.json';
import {SettingsService} from "./settings.service";
import {LocalType} from "../../interface/base";


@Injectable({
  providedIn: 'root'
})
export class I18nService {

  private localData: {[k: string]: string} = {};
  private localCache: {[k: string]: {[k: string]: any}} = {zh, en}
  local: LocalType = this.getStorage();
  constructor(
    private http: HttpClient,
    private settingsService: SettingsService,
    private nzI18nService: NzI18nService
  ) {
    this.getLocalFile();
  }

  private getLocalFile() {
    if (this.localCache[this.local]) {
      this.localData = this.localCache[this.local];
      return
    }
    this.http.get<{[k: string]: string}>(`${location.origin}/assets/local/${this.local}.json?h=20220418`).subscribe(v => {
      this.localData = v;
      this.localCache[this.local] = v;
    })
  }

  changeLocal(type: LocalType) {
    this.local = type;
    if (type === LocalType.ZH) {
      this.nzI18nService.setLocale(zh_CN)
    } else {
      this.nzI18nService.setLocale(en_US)
    }
    this.settingsService.updateCustomSetting('local', type).subscribe()
    this.getLocalFile();
  }

  getText(key: string, ...variable) {
    let valueStr = this.localData?.[key]
    if (variable.length) {
      variable.forEach((v, i) => {
        valueStr = valueStr?.replace(new RegExp(`{ɵɵ${i}}`, 'g'), v)
      })
    }
    return valueStr;
  }

  getStorage() {
    const local = this.settingsService.local;
    let res;
    if (Object.values(LocalType).includes(local)) {
      res = local
    } else {
      res = LocalType.ZH;
    }
    this.nzI18nService.setLocale(res === LocalType.ZH ? zh_CN : en_US)
    return res;
  }
}
