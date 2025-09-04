import { async, ComponentFixture, TestBed } from '@angular/core/testing';

import { EventsVariableComponent } from './events-variable.component';

describe('EventsVariableComponent', () => {
  let component: EventsVariableComponent;
  let fixture: ComponentFixture<EventsVariableComponent>;

  beforeEach(async(() => {
    TestBed.configureTestingModule({
      declarations: [ EventsVariableComponent ]
    })
    .compileComponents();
  }));

  beforeEach(() => {
    fixture = TestBed.createComponent(EventsVariableComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
