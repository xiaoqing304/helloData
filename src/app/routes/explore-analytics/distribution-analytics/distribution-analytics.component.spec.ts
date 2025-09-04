import { async, ComponentFixture, TestBed } from '@angular/core/testing';

import { DistributionAnalyticsComponent } from './distribution-analytics.component';

describe('DistributionAnalyticsComponent', () => {
  let component: DistributionAnalyticsComponent;
  let fixture: ComponentFixture<DistributionAnalyticsComponent>;

  beforeEach(async(() => {
    TestBed.configureTestingModule({
      declarations: [ DistributionAnalyticsComponent ]
    })
    .compileComponents();
  }));

  beforeEach(() => {
    fixture = TestBed.createComponent(DistributionAnalyticsComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
