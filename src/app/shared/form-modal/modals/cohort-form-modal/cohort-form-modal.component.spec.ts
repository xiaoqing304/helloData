import { async, ComponentFixture, TestBed } from '@angular/core/testing';

import { CohortFormModalComponent } from './cohort-form-modal.component';

describe('CohortFormModalComponent', () => {
  let component: CohortFormModalComponent;
  let fixture: ComponentFixture<CohortFormModalComponent>;

  beforeEach(async(() => {
    TestBed.configureTestingModule({
      declarations: [ CohortFormModalComponent ]
    })
    .compileComponents();
  }));

  beforeEach(() => {
    fixture = TestBed.createComponent(CohortFormModalComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
