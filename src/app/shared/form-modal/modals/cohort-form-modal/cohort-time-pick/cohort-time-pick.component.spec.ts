import { async, ComponentFixture, TestBed } from '@angular/core/testing';

import { CohortTimePickComponent } from './cohort-time-pick.component';

describe('CohortTimePickComponent', () => {
  let component: CohortTimePickComponent;
  let fixture: ComponentFixture<CohortTimePickComponent>;

  beforeEach(async(() => {
    TestBed.configureTestingModule({
      declarations: [ CohortTimePickComponent ]
    })
    .compileComponents();
  }));

  beforeEach(() => {
    fixture = TestBed.createComponent(CohortTimePickComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
