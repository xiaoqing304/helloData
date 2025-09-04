# 虚拟列表选择框

### 使用
参数与AntDesign Select组件基本一致。  
* 区别： 
- 需添加`[option]`和`[optionsFormatter]`属性；
- `Option`列表需用`ng-template`包裹,`let-`语法获得每项数据  
* 注意：  
- `option`需要是`{nzValue: any, nzLabel: string}`格式，或者传入`[optionsFormatter]`参数，值为函数, 格式为`(optionItem) => {nzValue: any, nzLabel: string`
- 暂不支持`select-group`  

### 例子
```angular2html
  <virtual-list-select [formControl]="value" nzMode="tags" [options]="list" [optionsFormatter]="optionsFormatter">
    <ng-template let-item>
      <virtual-option [nzValue]="item" [nzLabel]="item"></virtual-option>
    </ng-template>
    <virtual-option nzValue="*null*" nzLabel="*null*"></virtual-option>
    <virtual-option nzValue="*empty*" nzLabel="*empty*"></virtual-option>
  </virtual-list-select>
```
```typescript
import { Component } from '@angular/core';
import {FormBuilder} from "@angular/forms";

@Component({
  selector: 'app-my-component',
  templateUrl: './path.component.html',
  styleUrls: ['./path.component.css']
})
export class MyComponent {

  constructor(
    private fb: FormBuilder
  ) { }

  value = this.fb.control([])
  list = Array(300000).fill('').map((e, i) => i)

  optionsFormatter (item) {
    return {
      nzLabel: item,
      nzValue: item
    }
  }
}
```
