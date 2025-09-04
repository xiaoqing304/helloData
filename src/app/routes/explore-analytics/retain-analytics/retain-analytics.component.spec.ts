import { async, ComponentFixture, TestBed } from '@angular/core/testing';

import { RetainAnalyticsComponent } from './retain-analytics.component';

describe('RetainAnalyticsComponent', () => {
  let component: RetainAnalyticsComponent;
  let fixture: ComponentFixture<RetainAnalyticsComponent>;

  beforeEach(async(() => {
    TestBed.configureTestingModule({
      declarations: [ RetainAnalyticsComponent ]
    })
    .compileComponents();
  }));

  beforeEach(() => {
    fixture = TestBed.createComponent(RetainAnalyticsComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
