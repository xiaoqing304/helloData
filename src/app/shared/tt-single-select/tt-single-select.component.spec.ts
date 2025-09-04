import { async, ComponentFixture, TestBed } from '@angular/core/testing';

import { TtSingleSelectComponent } from './tt-single-select.component';

describe('TtSingleSelectComponent', () => {
  let component: TtSingleSelectComponent;
  let fixture: ComponentFixture<TtSingleSelectComponent>;

  beforeEach(async(() => {
    TestBed.configureTestingModule({
      declarations: [ TtSingleSelectComponent ]
    })
    .compileComponents();
  }));

  beforeEach(() => {
    fixture = TestBed.createComponent(TtSingleSelectComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
