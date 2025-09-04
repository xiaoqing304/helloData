import { async, ComponentFixture, TestBed } from '@angular/core/testing';

import { UserTabModalComponent } from './user-tab-modal.component';

describe('UserTabModalComponent', () => {
  let component: UserTabModalComponent;
  let fixture: ComponentFixture<UserTabModalComponent>;

  beforeEach(async(() => {
    TestBed.configureTestingModule({
      declarations: [ UserTabModalComponent ]
    })
    .compileComponents();
  }));

  beforeEach(() => {
    fixture = TestBed.createComponent(UserTabModalComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
