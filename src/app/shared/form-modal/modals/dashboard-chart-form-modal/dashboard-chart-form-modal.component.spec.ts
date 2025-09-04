import { async, ComponentFixture, TestBed } from '@angular/core/testing';

import { DashboardChartFormModalComponent } from './dashboard-chart-form-modal.component';

describe('DashboardChartFormModalComponent', () => {
  let component: DashboardChartFormModalComponent;
  let fixture: ComponentFixture<DashboardChartFormModalComponent>;

  beforeEach(async(() => {
    TestBed.configureTestingModule({
      declarations: [ DashboardChartFormModalComponent ]
    })
    .compileComponents();
  }));

  beforeEach(() => {
    fixture = TestBed.createComponent(DashboardChartFormModalComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
