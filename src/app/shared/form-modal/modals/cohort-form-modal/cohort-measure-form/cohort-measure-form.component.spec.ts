import { async, ComponentFixture, TestBed } from '@angular/core/testing';

import { CohortMeasureFormComponent } from './cohort-measure-form.component';

describe('CohortMeasureFormComponent', () => {
  let component: CohortMeasureFormComponent;
  let fixture: ComponentFixture<CohortMeasureFormComponent>;

  beforeEach(async(() => {
    TestBed.configureTestingModule({
      declarations: [ CohortMeasureFormComponent ]
    })
    .compileComponents();
  }));

  beforeEach(() => {
    fixture = TestBed.createComponent(CohortMeasureFormComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
