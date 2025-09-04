import { async, ComponentFixture, TestBed } from '@angular/core/testing';

import { TimeWindowSelectComponent } from './time-window-select.component';

describe('TimeWindowSelectComponent', () => {
  let component: TimeWindowSelectComponent;
  let fixture: ComponentFixture<TimeWindowSelectComponent>;

  beforeEach(async(() => {
    TestBed.configureTestingModule({
      declarations: [ TimeWindowSelectComponent ]
    })
    .compileComponents();
  }));

  beforeEach(() => {
    fixture = TestBed.createComponent(TimeWindowSelectComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
