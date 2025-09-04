import { Injectable } from '@angular/core';
import {BehaviorSubject} from "rxjs";
import {OptionsType} from "./virtual-list-select.type";

@Injectable()
export class VirtualListSelectService {

  private value: any | any[]
  private mode: 'default' | 'tags' | 'multiple' = 'default'
  private labelMap = new Map<any, string>()
  nzMaxTagCount: number = Infinity;
  valueChange$ = new BehaviorSubject(this.value);
  compareWith = (a: any, b: any) => a === b
  constructor() { }

  setMode (mode) {
    this.mode = mode
    this.reset()
  }
  onSelect (value, label): void {
    switch (this.mode) {
      case "tags":
      case "multiple":
        const i = this.value.findIndex(i => this.compareWith(i,value))
        if (i >= 0) {
          this.value.splice(i, 1)
        } else {
          if (this.nzMaxTagCount === 1) {
            this.value = [value]
          } else if (this.nzMaxTagCount > this.value.length) {
            this.value.push(value)
          }
        }
        break;
      case "default":
        this.value = value
        break
    }
    this.labelMap.set(value, label)
    this.valueChange$.next(this.value)
  }

  setValues (valuesData: OptionsType | OptionsType[]) {
    this.labelMap.clear()
    if (!valuesData) {
      this.value = this.mode === 'default' ? undefined : []
      return
    }
    if (this.mode === 'default') {
      const data =  valuesData as OptionsType
      this.value = data.nzValue
      this.labelMap.set(data.nzValue, data.nzLabel)
    } else {
      this.value = (<OptionsType[]>valuesData).map(i => {
        this.labelMap.set(i.nzValue, i.nzLabel)
        return i.nzValue
      }).slice(0, this.nzMaxTagCount)
    }
  }

  reset (): void {
    this.value = this.mode === 'default' ? '' : []
    this.labelMap.clear()
  }

  removeValue (value): void {
    if (this.mode === 'default') {
      this.value = ''
    } else {
      const i = this.value.findIndex(i => this.compareWith(i,value))
      if (i >= 0) this.value.splice(i, 0)
    }
    this.labelMap.delete(value)
  }

  isSelected (value): boolean {
    switch (this.mode) {
      case "tags":
      case "multiple":
        return !!this.value.find(i => this.compareWith(i, value))
      case "default":
        return this.compareWith(this.value, value)
    }
  }

  getLabel (value): string {
    return this.labelMap.get(value)
  }

  checkOptionType (option:object) {
    if (!option) return
    const isTypedOption = option.hasOwnProperty('nzValue') && option.hasOwnProperty('nzLabel')
    if (!isTypedOption) {
      console.error('格式错误。\noption需要包含nzLabel、nzValue属性,\n或者传递optionsFormatter函数。\n@Input() optionsFormatter: (OptionItem: any) => OptionsType\n')
    }
  }
}
