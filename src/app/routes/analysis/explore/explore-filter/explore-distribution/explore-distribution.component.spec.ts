import { async, ComponentFixture, TestBed } from '@angular/core/testing';

import { ExploreDistributionComponent } from './explore-distribution.component';

describe('ExploreDistributionComponent', () => {
  let component: ExploreDistributionComponent;
  let fixture: ComponentFixture<ExploreDistributionComponent>;

  beforeEach(async(() => {
    TestBed.configureTestingModule({
      declarations: [ ExploreDistributionComponent ]
    })
    .compileComponents();
  }));

  beforeEach(() => {
    fixture = TestBed.createComponent(ExploreDistributionComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
