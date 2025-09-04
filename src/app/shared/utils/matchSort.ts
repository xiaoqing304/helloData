/**
 * 按权重模糊查找并排序Object的数组
 * @param dataSource Object数组
 * @param matchKey 用来查找的文本，不区分大小写，可以空格分割 模糊匹配不同段
 * @param sortProperties 需要做匹配的属性，会将值转换为String进行查找,越靠前权重越大。
 * @param options 配置参数： weightInterval 权重因子，默认:100；matchCase 区分大小写,默认: false
 **/
import {isBlank} from "./unit";

export function matchSort<T>(
  dataSource: T[],
  matchKey: string,
  sortProperties: string[],
  options?: { weightInterval?: number, matchCase?: boolean }
): T[] {
  const weightInterval = options?.weightInterval || 100;
  const matchCase = options?.matchCase || false;
  const result = [];
  for (let i = 0; i < dataSource.length; i++) {
    const item = dataSource[i];
    let weight = 0;
    let allStr = '';
    for (let index = 0; index < sortProperties.length; index++) {
      const k = sortProperties[index];
      const str = String(getValue(item, k));
      allStr += ' ' + str
      const idx = findMatchIndex(str, matchKey, matchCase);
      if (idx >= 0) {
        const w = sortProperties.length - index
        weight += weightInterval ** w - (idx + str.length) * weightInterval ** (w - 1);
      }
    }
    if (findMatchIndex(allStr, matchKey, matchCase) >= 0) {
      weight += 1;
    }
    if (weight) {
      result.push({weight, item});
    }
  }
  result.sort((b, a) => a.weight - b.weight)
  return result.map(i => i.item)
}

function getValue(obj: any, key: string): any {
  if (!key) return '';
  if (key.includes('.') && !obj[key]) {
    const idx = key.indexOf('.')
    const data = obj[key.slice(0, idx)];
    if (!data) return ''
    return getValue(data, key.slice(idx + 1))
  } else {
    return obj[key]
  }
}

function findMatchIndex(label: string, key: string, matchCase: boolean) {
  const reg = new RegExp(key.replace(/\s+/g, '.*'), matchCase ? '' : 'i')
  const match = label.match(reg)
  return match ? match.index : -1
}


export function sortByKey<T extends Record<string, any>>(arr: T[], key: keyof T, dir: 'ascend' | 'descend' = 'ascend'): T[] {
  const hasKey = [];
  const noKey = [];
  arr.forEach(item => {
    if (!isBlank(item[key]) && !isNaN(item[key])) {
      hasKey.push(item);
    } else {
      noKey.push(item);
    }
  });

  return hasKey.sort((a, b) => (dir === 'ascend' ? 1 : -1) * (a[key] - b[key])).concat(noKey);
}
