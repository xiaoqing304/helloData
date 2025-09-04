import { async, ComponentFixture, TestBed } from '@angular/core/testing';

import { DistributionPercentNumberComponent } from './distribution-percent-number.component';

describe('DistributionPercentNumberComponent', () => {
  let component: DistributionPercentNumberComponent;
  let fixture: ComponentFixture<DistributionPercentNumberComponent>;

  beforeEach(async(() => {
    TestBed.configureTestingModule({
      declarations: [ DistributionPercentNumberComponent ]
    })
    .compileComponents();
  }));

  beforeEach(() => {
    fixture = TestBed.createComponent(DistributionPercentNumberComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
