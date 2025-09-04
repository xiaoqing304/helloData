import { async, ComponentFixture, TestBed } from '@angular/core/testing';

import { CalculationIndexComponent } from './calculation-index.component';

describe('CalculationIndexComponent', () => {
  let component: CalculationIndexComponent;
  let fixture: ComponentFixture<CalculationIndexComponent>;

  beforeEach(async(() => {
    TestBed.configureTestingModule({
      declarations: [ CalculationIndexComponent ]
    })
    .compileComponents();
  }));

  beforeEach(() => {
    fixture = TestBed.createComponent(CalculationIndexComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
