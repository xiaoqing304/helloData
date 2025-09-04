import { Input, Component, OnInit, ViewChild } from '@angular/core';
import {CalculationInfoComponent} from "../calculation-info/calculation-info.component";
import {CalculationFormulaComponent} from "../calculation-formula/calculation-formula.component";
import {forkJoin} from "rxjs";
import {Calculation} from "../../../../interface/track-meta";
import {map} from "rxjs/operators";
import {MetricService} from "../../../../core/services/metric.service";
@Component({
  selector: 'app-calculation-modal',
  templateUrl: './calculation-modal.component.html',
  styleUrls: ['./calculation-modal.component.less']
})
export class CalculationModalComponent implements OnInit {
  metric: Calculation;
  loading = false;
  @Input() id: number;
  @Input() isCopy:boolean
  @Input() business;
  @ViewChild(CalculationInfoComponent, {static: false}) calculationInfo: CalculationInfoComponent;
  @ViewChild(CalculationFormulaComponent, {static: false}) calculationFormula: CalculationFormulaComponent;
  constructor(
    private metricService: MetricService
  ) { }

  ngOnInit(): void {
    if (this.id) {
      this.loading = true;
      this.metricService.getMetricV2Detail(this.id).subscribe(v => {
        this.loading = false;
        this.metric = v;
      }, err => {
        this.loading = false;
      })
    } else {
    }
  }

  submit() {
    return forkJoin([
      this.calculationInfo.submit(),
      this.calculationFormula.submit()
    ]).pipe(map(v => {
      if (v.some(i => !i)) {
        return false;
      } else {
        return this.getParams();
      }
    }))
  }

  getParams() {
    return Object.assign({},
      this.calculationFormula.getParams(),
      this.calculationInfo.getParams()
    ) as Partial<Calculation>;
  }

}
