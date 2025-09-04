import { async, ComponentFixture, TestBed } from '@angular/core/testing';

import { UserBehaviorDataManagementComponent } from './user-behavior-data-management.component';

describe('UserBehaviorDataManagementComponent', () => {
  let component: UserBehaviorDataManagementComponent;
  let fixture: ComponentFixture<UserBehaviorDataManagementComponent>;

  beforeEach(async(() => {
    TestBed.configureTestingModule({
      declarations: [ UserBehaviorDataManagementComponent ]
    })
    .compileComponents();
  }));

  beforeEach(() => {
    fixture = TestBed.createComponent(UserBehaviorDataManagementComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
