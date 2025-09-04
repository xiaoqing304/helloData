import { async, ComponentFixture, TestBed } from '@angular/core/testing';

import { IntervalAnalyticsComponent } from './interval-analytics.component';

describe('IntervalAnalyticsComponent', () => {
  let component: IntervalAnalyticsComponent;
  let fixture: ComponentFixture<IntervalAnalyticsComponent>;

  beforeEach(async(() => {
    TestBed.configureTestingModule({
      declarations: [ IntervalAnalyticsComponent ]
    })
    .compileComponents();
  }));

  beforeEach(() => {
    fixture = TestBed.createComponent(IntervalAnalyticsComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
