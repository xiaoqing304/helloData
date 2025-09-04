import { async, ComponentFixture, TestBed } from '@angular/core/testing';

import { EventsCombineComponent } from './events-combine.component';

describe('EventsCombineComponent', () => {
  let component: EventsCombineComponent;
  let fixture: ComponentFixture<EventsCombineComponent>;

  beforeEach(async(() => {
    TestBed.configureTestingModule({
      declarations: [ EventsCombineComponent ]
    })
    .compileComponents();
  }));

  beforeEach(() => {
    fixture = TestBed.createComponent(EventsCombineComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
