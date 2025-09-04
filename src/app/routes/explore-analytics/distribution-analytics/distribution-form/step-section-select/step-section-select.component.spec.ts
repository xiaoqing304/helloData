import { async, ComponentFixture, TestBed } from '@angular/core/testing';

import { StepSectionSelectComponent } from './step-section-select.component';

describe('StepSectionSelectComponent', () => {
  let component: StepSectionSelectComponent;
  let fixture: ComponentFixture<StepSectionSelectComponent>;

  beforeEach(async(() => {
    TestBed.configureTestingModule({
      declarations: [ StepSectionSelectComponent ]
    })
    .compileComponents();
  }));

  beforeEach(() => {
    fixture = TestBed.createComponent(StepSectionSelectComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
