import { async, ComponentFixture, TestBed } from '@angular/core/testing';

import { DeviceWindowComponent } from './device-window.component';

describe('DeviceWindowComponent', () => {
  let component: DeviceWindowComponent;
  let fixture: ComponentFixture<DeviceWindowComponent>;

  beforeEach(async(() => {
    TestBed.configureTestingModule({
      declarations: [ DeviceWindowComponent ]
    })
    .compileComponents();
  }));

  beforeEach(() => {
    fixture = TestBed.createComponent(DeviceWindowComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
