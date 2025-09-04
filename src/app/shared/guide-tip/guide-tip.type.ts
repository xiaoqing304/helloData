import {TemplateRef, Type} from "@angular/core";

export const STORAGE_KEY = 'GUIDE_TIP_STATUS'

export type CloseTip = boolean | Promise<boolean> | null;

export interface GuideTipConf<T = any> {
  tipKey: string;
  once?: boolean;
  showOnPage?: string;
  autoClose?: boolean;
  allowShowMultiple?: boolean;
  duration?: number;

  showMask?: boolean;
  enableClickMaskClose?: boolean;
  title?: string;
  content?: string;
  icon?: string;
  iconTemplate?: TemplateRef<unknown>;
  footerButtons?: TipBtnConf<T>[];
  customContent?: Type<T>;
  width?: number;
}

export interface TipBtnConf<T> {
  label: string;
  disable?: boolean;
  loading?: boolean;
  type?: string;
  shape?: string;
  ghost?: boolean;
  size?: string;

  onClick?(this: TipBtnConf<T>, componentInstance?: T): CloseTip;
}

export interface GuideTipGroupConfig {
  groupKey: string;
  type?: 'Local' | 'Session';
  level?: number;
  keepOrderShow?: boolean;
  mustComplete?: boolean;
  tips: GuideTipConf[]
}

export interface GuideTipStorage {
  c: boolean; // complete
  n: number; // showCount
  t?: { [k: string]: { c: boolean; n: number } }
}

export interface PositionInfo {
  left: number;
  top: number;
  width: number;
  height: number
}

