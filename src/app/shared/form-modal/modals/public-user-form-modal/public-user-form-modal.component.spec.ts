import { async, ComponentFixture, TestBed } from '@angular/core/testing';

import { PublicUserFormModalComponent } from './public-user-form-modal.component';

describe('PublicUserFormModalComponent', () => {
  let component: PublicUserFormModalComponent;
  let fixture: ComponentFixture<PublicUserFormModalComponent>;

  beforeEach(async(() => {
    TestBed.configureTestingModule({
      declarations: [ PublicUserFormModalComponent ]
    })
    .compileComponents();
  }));

  beforeEach(() => {
    fixture = TestBed.createComponent(PublicUserFormModalComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
