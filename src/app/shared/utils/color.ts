import tinyColor from 'tinycolor2'

export const colors = [
  'blue',
  'black',
  'red',
  'green',
  // 'yellow',
  '#FF00FF',
  '#888888',
];


const hslToHex = (h, s, l, a): string => tinyColor({ h, s, l, a }).toRgbString()
const hslToRgb = (h, s, l, a): string => tinyColor({ h, s, l, a }).toRgbString()

export const createLightColor = (color) => {
  const {h, s, l, a} = tinyColor(color).toHsl()
  return hslToHex(h, s, .99, a)
}

export function calculateColor(from: string, to: string, rate: number): string {
  const {h, s, l, a} = tinyColor(from).toHsl();
  const toColor = tinyColor(createLightColor(to)).toHsl();
  return hslToRgb(
    h, // (toColor.h - h) * (1 - rate) + h,
    (toColor.s - s) * (1 - rate) + s,
    (toColor.l - l) * (1 - rate) + l,
    .7,
  );
}

export function linearColor(from: string, to: string, rate: number): string {
  const {h, s, l, a} = tinyColor(from).toHsl();
  const {h: tH, s: tS, l: tL, a: tA} = tinyColor(to).toHsl();
  return hslToHex(
    (tH - h) * (1 - rate) + h,
    (tS - s) * (1 - rate) + s,
    (tL - l) * (1 - rate) + l,
    (tA - a) * (1 - rate) + a
  )
}

export function getCategoryColor(i: string) {
  const colors = {
    '事件字段': '#25957b',
    '公共字段': '#9147a5',
    '业务参数': '#4a95b3',
    '用户属性': '#3d9542',
    '常用筛选': '#bdbd4e',
    '个体指标': '#5471c6',
    '漏斗指标': '#b1594a',
    'Measure': '#604dbf',
    'Compound': '#6b5e5e',
    '人群': '#c88b4a',
    '漏斗': '#885c4f',
    '画像人群': '#464e75',
  }
  return colors[i]
}

export function getCateColors() {
  return [
    '#25957b', '#9147a5', '#4a95b3', '#3d9542',
    '#bdbd4e', '#5471c6', '#b1594a', '#604dbf',
    '#6b5e5e', '#c88b4a', '#885c4f', '#464e75'
  ]
}

