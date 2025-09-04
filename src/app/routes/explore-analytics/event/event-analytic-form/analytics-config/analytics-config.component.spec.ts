import { async, ComponentFixture, TestBed } from '@angular/core/testing';

import { AnalyticsConfigComponent } from './analytics-config.component';

describe('AnalyticsConfigComponent', () => {
  let component: AnalyticsConfigComponent;
  let fixture: ComponentFixture<AnalyticsConfigComponent>;

  beforeEach(async(() => {
    TestBed.configureTestingModule({
      declarations: [ AnalyticsConfigComponent ]
    })
    .compileComponents();
  }));

  beforeEach(() => {
    fixture = TestBed.createComponent(AnalyticsConfigComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
