import {Component, forwardRef, OnInit} from '@angular/core';
import {NG_VALUE_ACCESSOR} from "@angular/forms";

@Component({
  selector: 'app-distribution-percent-number',
  templateUrl: './distribution-percent-number.component.html',
  styleUrls: ['./distribution-percent-number.component.less'],
  providers: [
    {
      provide: NG_VALUE_ACCESSOR,
      useExisting: forwardRef(() => DistributionPercentNumberComponent),
      multi: true
    }
  ]
})
export class DistributionPercentNumberComponent implements OnInit {

  value:number;
  options = [5, 25, 50, 75, 95];
  constructor() { }

  onChange = (value: any) => {}
  onTouched = () => {}

  writeValue(value: number): void {
    this.value = value;

  }

  registerOnChange(fn: (value: any) => void): void {
    this.onChange = fn;
  }

  registerOnTouched(fn: () => void): void {
    this.onTouched = fn;
  }
  ngOnInit(): void {
  }

  onBlur() {
    const value = String(this.value).replace(/\D/g, '');
    this.value = +value > 100 ? 100 : +value;
    this.onChange(this.value);
  }
}
