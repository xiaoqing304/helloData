import { async, ComponentFixture, TestBed } from '@angular/core/testing';

import { ReportScheduleInfoComponent } from './report-schedule-info.component';

describe('ReportScheduleInfoComponent', () => {
  let component: ReportScheduleInfoComponent;
  let fixture: ComponentFixture<ReportScheduleInfoComponent>;

  beforeEach(async(() => {
    TestBed.configureTestingModule({
      declarations: [ ReportScheduleInfoComponent ]
    })
    .compileComponents();
  }));

  beforeEach(() => {
    fixture = TestBed.createComponent(ReportScheduleInfoComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
