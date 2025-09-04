import {GuideTipDirective} from "./guide-tip.directive";
import {GuideTipConf, GuideTipGroupConfig, GuideTipStorage, STORAGE_KEY} from "./guide-tip.type";

export class GuideTipGroup {
  complete: boolean;
  type: 'Local' | 'Session';
  showCount: number;
  groupKey: string;
  level: number;
  keepOrderShow: boolean;
  mustComplete: boolean;
  tips: Tip[] = [];

  constructor(conf: GuideTipGroupConfig) {
    this.groupKey = conf.groupKey;
    this.level = conf.level;
    this.keepOrderShow = conf.keepOrderShow;
    this.mustComplete = conf.mustComplete;
    this.type = conf.type || 'Local';
    this.init(conf)
  }

  init(conf: GuideTipGroupConfig) {
    const storage = this.getStorage()
    this.complete = storage.c || false
    this.showCount = storage.n || 0
    this.tips = conf.tips.map(i => {
      const tip = new Tip(i, this);
      const tipStorage = storage.t[tip.guideKey]
      tip.complete = tipStorage && tipStorage.c || false;
      tip.showCount = tipStorage && tipStorage.n || 0;
      return tip
    })
  }

  getStorage(): GuideTipStorage {
    try {
      const storage = this.type === 'Local' ? localStorage : sessionStorage;
      const data = JSON.parse(storage.getItem(STORAGE_KEY)) as { [k: string]: GuideTipStorage };
      return data[this.groupKey] || {c: false, n: 0, t: {}}
    } catch (e) {
      return {c: false, n: 0, t: {}}
    }
  }

  updateStorage() {
    try {
      const data: GuideTipStorage = {
        c: this.complete,
        n: this.showCount,
        t: {}
      }
      this.tips.forEach(i => data.t[i.guideKey] = {c: i.complete, n: i.showCount});
      const storage = this.type === 'Local' ? localStorage : sessionStorage;
      const res = JSON.parse(storage.getItem(STORAGE_KEY)) as { [k: string]: GuideTipStorage } || {};
      res[this.groupKey] = data;
      storage.setItem(STORAGE_KEY, JSON.stringify(res));
    } catch (e) {
      console.error(e)
    }
  }


}

export class Tip {
  guideKey: string;
  complete: boolean;
  showCount: number;
  private options: GuideTipConf;
  private directives: GuideTipDirective[] = [];

  constructor(conf: GuideTipConf, public group: GuideTipGroup) {
    this.options = conf;
    this.guideKey = conf.tipKey;
  }

  show() {
    if (!this.directives.length) return;
    if (this.options.allowShowMultiple) {
      this.directives.forEach(i => {
        i.showTip(this.options)
      })
    } else {
      this.directives[0].showTip(this.options)
    }
    this.showCount++;
  }

  onClose () {
    this.complete = true;
    this.group.updateStorage();
  }

  registerDirectiveInstance(instance: GuideTipDirective) {
    this.directives.push(instance)
  }

  unloadDirectiveInstance(instance?: GuideTipDirective) {
    if (instance) {
      const idx = this.directives.indexOf(instance);
      if (idx>=0) this.directives.splice(idx, 1);
    } else {
      this.directives.splice(0, this.directives.length);
    }
  }

}
