import { async, ComponentFixture, TestBed } from '@angular/core/testing';

import { PredefinedMetricComponent } from './predefined-metric.component';

describe('PredefinedMetricComponent', () => {
  let component: PredefinedMetricComponent;
  let fixture: ComponentFixture<PredefinedMetricComponent>;

  beforeEach(async(() => {
    TestBed.configureTestingModule({
      declarations: [ PredefinedMetricComponent ]
    })
    .compileComponents();
  }));

  beforeEach(() => {
    fixture = TestBed.createComponent(PredefinedMetricComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
