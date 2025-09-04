import { async, ComponentFixture, TestBed } from '@angular/core/testing';

import { PermissionStaffSelectComponent } from './permission-staff-select.component';

describe('PermissionStaffSelectComponent', () => {
  let component: PermissionStaffSelectComponent;
  let fixture: ComponentFixture<PermissionStaffSelectComponent>;

  beforeEach(async(() => {
    TestBed.configureTestingModule({
      declarations: [ PermissionStaffSelectComponent ]
    })
    .compileComponents();
  }));

  beforeEach(() => {
    fixture = TestBed.createComponent(PermissionStaffSelectComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
