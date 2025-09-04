import { async, ComponentFixture, TestBed } from '@angular/core/testing';

import { CohortActivityPickComponent } from './cohort-activity-pick.component';

describe('CohortActivityPickComponent', () => {
  let component: CohortActivityPickComponent;
  let fixture: ComponentFixture<CohortActivityPickComponent>;

  beforeEach(async(() => {
    TestBed.configureTestingModule({
      declarations: [ CohortActivityPickComponent ]
    })
    .compileComponents();
  }));

  beforeEach(() => {
    fixture = TestBed.createComponent(CohortActivityPickComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
