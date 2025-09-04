import { async, ComponentFixture, TestBed } from '@angular/core/testing';

import { UserPortraitTagManagementComponent } from './user-portrait-tag-management.component';

describe('UserPortraitTagManagementComponent', () => {
  let component: UserPortraitTagManagementComponent;
  let fixture: ComponentFixture<UserPortraitTagManagementComponent>;

  beforeEach(async(() => {
    TestBed.configureTestingModule({
      declarations: [ UserPortraitTagManagementComponent ]
    })
    .compileComponents();
  }));

  beforeEach(() => {
    fixture = TestBed.createComponent(UserPortraitTagManagementComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
