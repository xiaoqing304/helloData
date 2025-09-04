import { async, ComponentFixture, TestBed } from '@angular/core/testing';

import { RetainChartComponent } from './retain-chart.component';

describe('RetainChartComponent', () => {
  let component: RetainChartComponent;
  let fixture: ComponentFixture<RetainChartComponent>;

  beforeEach(async(() => {
    TestBed.configureTestingModule({
      declarations: [ RetainChartComponent ]
    })
    .compileComponents();
  }));

  beforeEach(() => {
    fixture = TestBed.createComponent(RetainChartComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
