import { async, ComponentFixture, TestBed } from '@angular/core/testing';

import { CrowdUserManagementComponent } from './crowd-user-management.component';

describe('CrowdUserManagementComponent', () => {
  let component: CrowdUserManagementComponent;
  let fixture: ComponentFixture<CrowdUserManagementComponent>;

  beforeEach(async(() => {
    TestBed.configureTestingModule({
      declarations: [ CrowdUserManagementComponent ]
    })
    .compileComponents();
  }));

  beforeEach(() => {
    fixture = TestBed.createComponent(CrowdUserManagementComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
