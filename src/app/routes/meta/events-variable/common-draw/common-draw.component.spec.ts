import { async, ComponentFixture, TestBed } from '@angular/core/testing';

import { CommonDrawComponent } from './common-draw.component';

describe('CommonDrawComponent', () => {
  let component: CommonDrawComponent;
  let fixture: ComponentFixture<CommonDrawComponent>;

  beforeEach(async(() => {
    TestBed.configureTestingModule({
      declarations: [ CommonDrawComponent ]
    })
    .compileComponents();
  }));

  beforeEach(() => {
    fixture = TestBed.createComponent(CommonDrawComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
