export function getUuid() {
  const s = [];
  const hexDigits = '0123456789abcdef';
  for (let i = 0; i < 36; i++) {
    s[i] = hexDigits.substr(Math.floor(Math.random() * 0x10), 1);
  }
  s[14] = '4'; // bits 12-15 of the time_hi_and_version field to 0010
  s[19] = hexDigits.substr((s[19] && 0x3) || 0x8, 1); // bits 6-7 of the clock_seq_hi_and_reserved to 01
  s[8] = s[13] = s[18] = s[23] = '-';

  const uuid = s.join('');
  return uuid;
}

function getRandomInt(min: number, max: number): number {
  const Range = max - min;
  const Rand = Math.random();
  return (min + Math.round(Rand * Range));
}

export function getChartId(userName) {
  const time = Date.now();
  const uuid = 'chartG' + time + userName.substr(0, 1) + getRandomInt(0, 9) + getRandomInt(0, 9) + getRandomInt(0, 9);
  return uuid;
}

export function getSourcePage() {
  const path = location.pathname;
  if (path.startsWith('/analysis/explore')) {
    return path.split('/').pop();
  } else if (path.includes('dashboard')) {
    return 'dashboard'
  } else if (path.includes('crowd')) {
    return 'crowd'
  }  else if (path.includes('retain')) {
    return 'retention'
  } else if (path.includes('explore-analytics')) {
    return 'explore-analytics'
  }else {
    return path
  }
}

/**
 * 是一个正常的数字 不包含 NaN Infinity
 * */
export function isValidNumber(num: any) {
  return typeof num === 'number' && isFinite(num);
}

export function equalObj(a: Record<any, any>, b: Record<any, any>, match?: string[]) {
  if (!match) {
    return a && b && Object.keys(a).length === Object.keys(b).length && Object.keys(a).every(k => a[k] === b[k])
  } else {
    return a && b && match.every(k => a[k] === b[k])
  }
}
