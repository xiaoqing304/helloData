import { async, ComponentFixture, TestBed } from '@angular/core/testing';

import { EventAnalyticFormComponent } from './event-analytic-form.component';

describe('EventAnalyticFormComponent', () => {
  let component: EventAnalyticFormComponent;
  let fixture: ComponentFixture<EventAnalyticFormComponent>;

  beforeEach(async(() => {
    TestBed.configureTestingModule({
      declarations: [ EventAnalyticFormComponent ]
    })
    .compileComponents();
  }));

  beforeEach(() => {
    fixture = TestBed.createComponent(EventAnalyticFormComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
