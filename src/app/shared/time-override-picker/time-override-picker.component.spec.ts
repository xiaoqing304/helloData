import { async, ComponentFixture, TestBed } from '@angular/core/testing';

import { TimeOverridePickerComponent } from './time-override-picker.component';

describe('TimeOverridePickerComponent', () => {
  let component: TimeOverridePickerComponent;
  let fixture: ComponentFixture<TimeOverridePickerComponent>;

  beforeEach(async(() => {
    TestBed.configureTestingModule({
      declarations: [ TimeOverridePickerComponent ]
    })
    .compileComponents();
  }));

  beforeEach(() => {
    fixture = TestBed.createComponent(TimeOverridePickerComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
