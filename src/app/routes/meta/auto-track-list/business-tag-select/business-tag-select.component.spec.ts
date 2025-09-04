import { async, ComponentFixture, TestBed } from '@angular/core/testing';

import { BusinessTagSelectComponent } from './business-tag-select.component';

describe('BusinessTagSelectComponent', () => {
  let component: BusinessTagSelectComponent;
  let fixture: ComponentFixture<BusinessTagSelectComponent>;

  beforeEach(async(() => {
    TestBed.configureTestingModule({
      declarations: [ BusinessTagSelectComponent ]
    })
    .compileComponents();
  }));

  beforeEach(() => {
    fixture = TestBed.createComponent(BusinessTagSelectComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
