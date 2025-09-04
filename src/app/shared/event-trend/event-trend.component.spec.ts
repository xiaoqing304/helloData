import { async, ComponentFixture, TestBed } from '@angular/core/testing';

import { EventTrendComponent } from './event-trend.component';

describe('EventTrendComponent', () => {
  let component: EventTrendComponent;
  let fixture: ComponentFixture<EventTrendComponent>;

  beforeEach(async(() => {
    TestBed.configureTestingModule({
      declarations: [ EventTrendComponent ]
    })
    .compileComponents();
  }));

  beforeEach(() => {
    fixture = TestBed.createComponent(EventTrendComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
