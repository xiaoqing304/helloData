import { async, ComponentFixture, TestBed } from '@angular/core/testing';

import { TimePickControlComponent } from './time-pick-control.component';

describe('TimePickControlComponent', () => {
  let component: TimePickControlComponent;
  let fixture: ComponentFixture<TimePickControlComponent>;

  beforeEach(async(() => {
    TestBed.configureTestingModule({
      declarations: [ TimePickControlComponent ]
    })
    .compileComponents();
  }));

  beforeEach(() => {
    fixture = TestBed.createComponent(TimePickControlComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
