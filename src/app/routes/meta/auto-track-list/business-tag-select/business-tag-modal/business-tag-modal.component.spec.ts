import { async, ComponentFixture, TestBed } from '@angular/core/testing';

import { BusinessTagModalComponent } from './business-tag-modal.component';

describe('BusinessTagModalComponent', () => {
  let component: BusinessTagModalComponent;
  let fixture: ComponentFixture<BusinessTagModalComponent>;

  beforeEach(async(() => {
    TestBed.configureTestingModule({
      declarations: [ BusinessTagModalComponent ]
    })
    .compileComponents();
  }));

  beforeEach(() => {
    fixture = TestBed.createComponent(BusinessTagModalComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
