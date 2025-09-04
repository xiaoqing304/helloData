import { async, ComponentFixture, TestBed } from '@angular/core/testing';

import { IntervalTableComponent } from './interval-table.component';

describe('IntervalTableComponent', () => {
  let component: IntervalTableComponent;
  let fixture: ComponentFixture<IntervalTableComponent>;

  beforeEach(async(() => {
    TestBed.configureTestingModule({
      declarations: [ IntervalTableComponent ]
    })
    .compileComponents();
  }));

  beforeEach(() => {
    fixture = TestBed.createComponent(IntervalTableComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
