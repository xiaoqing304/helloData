import {
  ChangeDetectionStrategy,
  ChangeDetectorRef,
  Component,
  forwardRef,
  HostBinding,
  Input,
  OnInit
} from '@angular/core';
import {InputBoolean, TransferSearchChange} from "ng-zorro-antd";
import {DashboardService} from "../../core/services/dashboard.service";
import {DashboardTransferItem} from "./interface";
import {ControlValueAccessor, NG_VALUE_ACCESSOR} from "@angular/forms";
import {DashboardInfo} from "../../interface/dashboard";
import {DeviceService} from "../../core/services/device.service";

@Component({
  changeDetection: ChangeDetectionStrategy.OnPush,
  selector: 'app-dashboard-transfer',
  templateUrl: './dashboard-transfer.component.html',
  styleUrls: ['./dashboard-transfer.component.less'],
  providers: [
    {
      provide: NG_VALUE_ACCESSOR,
      useExisting: forwardRef(() => DashboardTransferComponent),
      multi: true
    }
  ]
})
export class DashboardTransferComponent implements OnInit, ControlValueAccessor {

  values: string[] = [];
  list: DashboardTransferItem[] = [];
  checkedList: DashboardTransferItem[] = [];
  dashboardList: DashboardInfo[] = [];
  @Input() @InputBoolean() disabled: boolean;

  @HostBinding('class.is-mobile') get isMobile () {
    return this.deviceService.isMobile;
  }
  constructor(
    private deviceService: DeviceService,
    private dashboardService: DashboardService,
    private cdr: ChangeDetectorRef
  ) {
  }

  onChange = (value: string[]) => {
  }
  onTouched = () => {
  }

  writeValue(value: string[]): void {
    this.values = value || [];
    this.updateList();
  }

  registerOnChange(fn: (value: string[]) => void): void {
    this.onChange = fn;
  }

  registerOnTouched(fn: () => void): void {
    this.onTouched = fn;
  }

  setDisabledState(isDisabled: boolean) {
    this.disabled = isDisabled;
  }

  ngOnInit(): void {
    this.initList();
  }

  initList() {
    this.dashboardService.listDashboard({fetch_all: 1}).subscribe(v => {
      this.dashboardList = v || [];
      this.updateList();
    })
  }

  updateList() {
    const checkedList = [];
    this.list = this.dashboardList.filter(i => i.status).map(i => {
      const item = {
        ...i,
        title: i.name,
        checked: this.values?.includes(i.dashboard_id),
      }
      if (item.checked) {
        checkedList.push(item)
      }
      return item;
    });
    this.checkedList = checkedList;
    this.cdr.detectChanges();
  }

  changeItem(ev: DashboardTransferItem) {
    if (ev.disabled) {
      return;
    }
    ev.checked = !ev.checked;
    if (this.checkedList.includes(ev)) {
      this.checkedList.splice(this.checkedList.indexOf(ev), 1);
    } else {
      this.checkedList.push(ev);
    }
  }

  select(ev: DashboardTransferItem) {
    this.changeItem(ev);
    this.checkedList = [...this.checkedList];
    this.onSelectChange();
    this.cdr.detectChanges();
  }

  selectAll(items: DashboardTransferItem[]) {
    for (let i = 0; i < items.length; i++) {
      this.changeItem(items[i])
    }
    this.checkedList = [...this.checkedList];
    this.onSelectChange();
    this.cdr.detectChanges();
  }

  onSelectChange() {
    this.onChange(this.checkedList.map(i => i.dashboard_id));
  }
}
