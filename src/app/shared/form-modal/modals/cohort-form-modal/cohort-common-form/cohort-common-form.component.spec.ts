import { async, ComponentFixture, TestBed } from '@angular/core/testing';

import { CohortCommonFormComponent } from './cohort-common-form.component';

describe('CohortCommonFormComponent', () => {
  let component: CohortCommonFormComponent;
  let fixture: ComponentFixture<CohortCommonFormComponent>;

  beforeEach(async(() => {
    TestBed.configureTestingModule({
      declarations: [ CohortCommonFormComponent ]
    })
    .compileComponents();
  }));

  beforeEach(() => {
    fixture = TestBed.createComponent(CohortCommonFormComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
