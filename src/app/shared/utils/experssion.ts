import {FormControl, FormGroup} from "@angular/forms";

export interface ParsedExpTokens {
  operators: string[];
  variables: string[];
}

export function parseExpression(exp: string): ParsedExpTokens | null {
  let lastToken = ''
  const operators: string[] = []
  const variables: string[] = [];
  for (let i = 0; i < exp.length; i++) {
    const k = exp[i].trim().toUpperCase();
    if (k === '') {
      continue
    } else if (isExpOperator(k)) {
      operators.push(k)
    } else if (isExpVarWord(k)) {
      if (isExpVarWord(exp[i + 1])) {
        lastToken += k
      } else {
        variables.push(lastToken + k)
        lastToken = ''
      }
    } else {
      return null
    }
  }
  return {operators, variables}
}

export function isExpVarWord(w: string) {
  return /^[A-Z0-9$]+$/i.test(w)
}

export function isExpOperator(op: string, onlyCalculate?: boolean) {
  const ops = ['+', '-', '*', '/'];
  if (!onlyCalculate) {
    ops.push('(', ')')
  }
  return ops.includes(op);
}

export function tokensToString(tokens: ParsedExpTokens, replace?: (variable: string, isVar?: boolean) => string) {
  replace = replace || (v => v);
  const tokenArr = [tokens.operators, tokens.variables];
  let cate = 0;
  let res = '';
  let last = '';
  let moved = false;
  while (tokenArr.flat().length) {
    const cur = tokenArr[cate % 2][0];
    if ((last === '' || isExpOperator(last, true))) {
      if (cur === '(' || isExpVarWord(cur)) {
        const v = replace(tokenArr[cate % 2].shift(), cate % 2 === 1)
        res += v;
        last = v;
        cate++;
        moved = false;
      } else if (moved) {
        throw new Error('invalid: ' + res + ', ' + cur)
      } else {
        moved = true;
        cate++
      }
    } else if (last === ')' && isExpOperator(cur, true)){
      // true
    } else if (isExpVarWord(last) && (isExpOperator(cur, true) || cur === ')')) {
      // true
    }

  }
}


export class ExpressionCell {
  children: ExpressionCell[] = [];
  group?: FormGroup;
  control?: FormControl;
  disabled?: boolean;

  constructor(
    public str?: string | null,
    public isGroup?: boolean
  ) {}

  get isOperator() {
    return isExpOperator(this.str, true)
  }

  add(c: ExpressionCell) {
    this.children.push(c);
  }

  toString() {
    if (this.isGroup) {
      return `(${this.children.map(i => i.toString()).join(' ')})`
    } else {
      return this.str;
    }
  }

}


export function parseExpressionToCell(exp: string) {
  const res: ExpressionCell[] = [];
  let lastToken = ''
  let groups: ExpressionCell[] = [];
  for (let i = 0; i < exp.length; i++) {
    const k = exp[i].trim().toUpperCase();
    const curGroup = groups[groups.length - 1];
    const prevCell = curGroup ? curGroup.children[curGroup?.children.length - 1] : res[res.length - 1];
    if (k === '') {
      continue
    } else if (k === '(') {
      const cell = new ExpressionCell(null, true)
      if (curGroup) {
        curGroup.add(cell)
      } else {
        res.push(cell)
      }
      groups.push(cell);
      if (prevCell && !prevCell.isOperator) {
        throw new Error('invalid: ' + res.map(i => i.toString()).join(' ') + ', ' + k)
      }
    } else if (k === ')') {
      if (!groups.length || !curGroup?.children.length || prevCell?.isOperator) {
        throw new Error('invalid: ' + res.map(i => i.toString()).join(' ') + ', ' + k)
      }
      groups.pop();
    } else if (isExpOperator(k, true)) {
      if (prevCell?.isOperator || !['+', '-'].includes(k) && !prevCell) {
        throw new Error('invalid: ' + res.map(i => i.toString()).join(' ') + ', ' + k)
      } else {
        if (curGroup) {
          curGroup.add(new ExpressionCell(k))
        } else {
          res.push(new ExpressionCell(k))
        }
      }
    } else if (isExpVarWord(k)) {
      if (exp[i + 1] && isExpVarWord(exp[i + 1])) {
        lastToken += k
      } else {
        if (!prevCell || prevCell.isOperator) {
          if (curGroup) {
            curGroup.add(new ExpressionCell(lastToken + k))
          } else {
            res.push(new ExpressionCell(lastToken + k))
          }
          lastToken = ''
        } else {
          throw new Error('invalid: ' + res.map(i => i.toString()).join(' ') + ', ' + k)
        }
      }
    } else {
      throw new Error('invalid: ' + res.map(i => i.toString()).join(' ') + ', ' + k)
    }
  }

  if (groups.length || lastTokenCell(res)?.isOperator) {
    console.error(groups, lastTokenCell(res));
    throw new Error('invalid: ' + res.map(i => i.toString()).join(' '))
  }
  return res;
}

function lastTokenCell(cells: ExpressionCell[]) {
  let cur = cells[cells.length - 1];
  while (cur?.isGroup) {
    cur = cur.children[cur.children.length - 1];
  }
  return cur;
}

export function getExpressionVarToken(exp: string) {
  return exp?.split(/(?:[+\-*\/()\s])/).filter(i => i)
}

export  function numToLetter(i: number): string {
  // todo 大于26
  return String.fromCharCode(65 + i);
}
export  function letterToNum(l: string): number {
  // todo 大于26
  return l.charCodeAt(0) - 65
}

export function forEachExpCells(cells: ExpressionCell[], callback: (item: ExpressionCell, parent: ExpressionCell, index: number) => void, parent?: ExpressionCell) {
  cells.forEach((item, index) => {
    if (item.isGroup) {
      forEachExpCells(item.children, callback, item)
    } else {
      callback(item, parent, index);
    }
  })
}
