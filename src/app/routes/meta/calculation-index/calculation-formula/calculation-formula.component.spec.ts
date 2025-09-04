import { async, ComponentFixture, TestBed } from '@angular/core/testing';

import { CalculationFormulaComponent } from './calculation-formula.component';

describe('CalculationFormulaComponent', () => {
  let component: CalculationFormulaComponent;
  let fixture: ComponentFixture<CalculationFormulaComponent>;

  beforeEach(async(() => {
    TestBed.configureTestingModule({
      declarations: [ CalculationFormulaComponent ]
    })
    .compileComponents();
  }));

  beforeEach(() => {
    fixture = TestBed.createComponent(CalculationFormulaComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
