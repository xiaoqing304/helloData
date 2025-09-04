import { async, ComponentFixture, TestBed } from '@angular/core/testing';

import { ExperimentSelectComponent } from './experiment-select.component';

describe('ExperimentSelectComponent', () => {
  let component: ExperimentSelectComponent;
  let fixture: ComponentFixture<ExperimentSelectComponent>;

  beforeEach(async(() => {
    TestBed.configureTestingModule({
      declarations: [ ExperimentSelectComponent ]
    })
    .compileComponents();
  }));

  beforeEach(() => {
    fixture = TestBed.createComponent(ExperimentSelectComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
