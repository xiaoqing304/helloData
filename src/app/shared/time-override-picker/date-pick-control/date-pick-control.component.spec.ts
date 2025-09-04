import { async, ComponentFixture, TestBed } from '@angular/core/testing';

import { DatePickControlComponent } from './date-pick-control.component';

describe('TimePickControlComponent', () => {
  let component: DatePickControlComponent;
  let fixture: ComponentFixture<DatePickControlComponent>;

  beforeEach(async(() => {
    TestBed.configureTestingModule({
      declarations: [ DatePickControlComponent ]
    })
    .compileComponents();
  }));

  beforeEach(() => {
    fixture = TestBed.createComponent(DatePickControlComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
