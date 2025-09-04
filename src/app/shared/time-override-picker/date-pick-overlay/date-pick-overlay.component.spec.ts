import { async, ComponentFixture, TestBed } from '@angular/core/testing';

import { DatePickOverlayComponent } from './date-pick-overlay.component';

describe('DatePickOverlayComponent', () => {
  let component: DatePickOverlayComponent;
  let fixture: ComponentFixture<DatePickOverlayComponent>;

  beforeEach(async(() => {
    TestBed.configureTestingModule({
      declarations: [ DatePickOverlayComponent ]
    })
    .compileComponents();
  }));

  beforeEach(() => {
    fixture = TestBed.createComponent(DatePickOverlayComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
