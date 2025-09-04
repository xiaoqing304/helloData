import {
  ChangeDetectionStrategy,
  ChangeDetectorRef,
  Component,
  forwardRef,
  Input, OnChanges,
  OnInit, SimpleChanges,
  ViewChild
} from '@angular/core';
import {InputBoolean, NzFormatEmitEvent, NzTreeComponent, NzTreeNodeOptions} from "ng-zorro-antd";
import {MetaService} from "../../core/services/meta.service";
import {ControlValueAccessor, NG_VALUE_ACCESSOR} from "@angular/forms";
import {map} from "rxjs/operators";

@Component({
  changeDetection: ChangeDetectionStrategy.OnPush,
  selector: 'app-table-select',
  templateUrl: './table-select.component.html',
  styleUrls: ['./table-select.component.less'],
  providers: [
    {
      provide: NG_VALUE_ACCESSOR,
      useExisting: forwardRef(() => TableSelectComponent),
      multi: true,
    }
  ]
})
export class TableSelectComponent implements OnInit, OnChanges, ControlValueAccessor {

  nodes: NzTreeNodeOptions[] = [];
  expandedKeys: string[] = []
  selectedKeys: string[] = []
  loading = true;
  value: string = '';
  onChange = (v: string) => {
  };
  onTouched = () => {
  };
  @Input() @InputBoolean() disabled;

  @ViewChild(NzTreeComponent, {static: false}) treeComp: NzTreeComponent;

  constructor(
    private metaService: MetaService,
    private changeDetectorRef: ChangeDetectorRef
  ) {
  }

  registerOnChange(fn: (v: string) => void) {
    this.onChange = fn;
  }

  registerOnTouched(fn: () => void) {
    this.onTouched = fn;
  }
  setDisabledState(isDisabled: boolean) {
    this.updateDisabledStatus(isDisabled);
  }

  writeValue(value: string) {
    this.value = value;
    this.updateSelectNode();
  }
  ngOnChanges(changes: SimpleChanges) {
    if (changes.hasOwnProperty('disabled')) {
      this.updateDisabledStatus(changes.disabled.currentValue);
    }
  }

  ngOnInit(): void {
    this.fetchDatabase();
  }

  updateDisabledStatus(isDisabled) {
    this.disabled = !!isDisabled;
    this.nodes = this.nodes.map(item => {
      item.disabled = this.disabled;
      if (item.children) {
        item.children.forEach(i => i.disabled = this.disabled)
      }
      return item;
    })
    this.changeDetectorRef.detectChanges();
  }

  updateSelectNode() {
    const [parentKey, childKey] = this.value?.split('.') || [];
    if (!this.nodes.length || this.loading) {
      return;
    }
    if (parentKey) {
      const node = this.nodes.find(i => i.key === parentKey);
      if (!node.children?.length) {
        this.loading = true;
        this.fetchDatabaseTables(parentKey).subscribe(v => {
          node.children = v;
          this.nodes = [...this.nodes];
          this.expandedKeys = [parentKey];
          this.selectedKeys = childKey ? [childKey] : [];
          this.loading = false;
          const idx = this.nodes.indexOf(node) + v.findIndex(i => i.key === childKey);
          setTimeout(() => {
            this.treeComp.cdkVirtualScrollViewport.scrollToIndex(idx);
          })
          this.changeDetectorRef.detectChanges();
        })
      } else {
        this.expandedKeys = [parentKey];
        this.selectedKeys = childKey ? [childKey] : [];
      }
    }
    this.changeDetectorRef.detectChanges();
  }

  fetchDatabase() {
    this.loading = true;
    this.metaService.getDatabase().subscribe(v => {
      this.nodes = v.map(i => ({
        title: i,
        key: i,
        disabled: this.disabled,
        isLeaf: false,
        selectable: false
      }));
      this.loading = false;
      this.updateSelectNode();
    }, error => {
      this.loading = false;
      this.changeDetectorRef.detectChanges();
    })
  }

  fetchDatabaseTables(key: string) {
    return this.metaService.getDatabaseTables(key).pipe(map(v => v.map(i => ({
      title: i.name,
      key: i.name,
      disabled: this.disabled,
      isLeaf: true
    }))));
  }

  expandNode({node}: NzFormatEmitEvent) {
    if (node.isLeaf || node.children.length || node.origin.loaded) {
      return;
    }
    node.isLoading = true;

    this.fetchDatabaseTables(node.key).subscribe(v => {
      node.origin.loaded = true;
      node.addChildren(v);
      node.isLoading = false;
      node.isExpanded = true;
    }, error => {
      node.isLoading = false;
    })
  }

  clickNode(event: NzFormatEmitEvent) {
    const {node} = event;
    if (!node.isLeaf) {
      if (!node.isExpanded) {
        this.expandNode(event);
      } else {
        node.isExpanded = false;
      }
    } else {
      this.selectChange();
    }
  }

  selectChange() {
    const [node] = this.treeComp.getSelectedNodeList();
    if (node) {
      this.value = node.parentNode.key + '.' + node.key;
    } else {
      this.value = '';
    }
    console.log('SelectChange', this.value);
    this.onChange(this.value);
  }

}
