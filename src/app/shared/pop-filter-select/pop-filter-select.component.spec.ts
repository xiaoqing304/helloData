import { async, ComponentFixture, TestBed } from '@angular/core/testing';

import { PopFilterSelectComponent } from './pop-filter-select.component';

describe('PopFilterSelectComponent', () => {
  let component: PopFilterSelectComponent;
  let fixture: ComponentFixture<PopFilterSelectComponent>;

  beforeEach(async(() => {
    TestBed.configureTestingModule({
      declarations: [ PopFilterSelectComponent ]
    })
    .compileComponents();
  }));

  beforeEach(() => {
    fixture = TestBed.createComponent(PopFilterSelectComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
