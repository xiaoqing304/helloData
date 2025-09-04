import { async, ComponentFixture, TestBed } from '@angular/core/testing';

import { EventDetailFormComponent } from './event-detail-form.component';

describe('EventDetailFormComponent', () => {
  let component: EventDetailFormComponent;
  let fixture: ComponentFixture<EventDetailFormComponent>;

  beforeEach(async(() => {
    TestBed.configureTestingModule({
      declarations: [ EventDetailFormComponent ]
    })
    .compileComponents();
  }));

  beforeEach(() => {
    fixture = TestBed.createComponent(EventDetailFormComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
