import { async, ComponentFixture, TestBed } from '@angular/core/testing';

import { PopSelectComponent } from './pop-select.component';

describe('PopSelectComponent', () => {
  let component: PopSelectComponent;
  let fixture: ComponentFixture<PopSelectComponent>;

  beforeEach(async(() => {
    TestBed.configureTestingModule({
      declarations: [ PopSelectComponent ]
    })
    .compileComponents();
  }));

  beforeEach(() => {
    fixture = TestBed.createComponent(PopSelectComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
