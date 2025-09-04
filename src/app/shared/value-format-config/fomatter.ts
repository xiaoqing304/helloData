import {CustomValueFormatter, ValueFormatter} from "../../interface/track-meta";
import {formatNumber} from "../utils/unit";

export function createValueFormatter(f: ValueFormatter): (v: number) => string {
  if (f === 'rate') {
    return (v: number) => formatNumber(v * 100) + '%'
  } else if (isCustomFormatter(f)) {
    return createFunction(f as CustomValueFormatter);
  } else {
    return formatNumber
  }
}

export function isCustomFormatter(f: ValueFormatter) {
  return f && typeof f !== 'string' && f.expression && isValidExpression(f.expression);
}

export function isValidExpression(exp: string) {
  return /^[$~|^&+\-*\/\d\s()]+$/.test(exp) && testExp(exp)
}

export function testExp(exp: string) {
  try {
    return !isNaN(new Function('$', 'return ' + exp)(1))
  } catch (e) {
    return false
  }
}

function createFunction(f: CustomValueFormatter) {
  const expFn = new Function('$', 'return ' + f.expression);
  return (v: number) => formatNumber(expFn(v)) + (f.unit || "")
}
