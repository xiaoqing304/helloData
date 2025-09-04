import { async, ComponentFixture, TestBed } from '@angular/core/testing';

import { EventsCombineFormComponent } from './events-combine-form.component';

describe('EventsCombineFormComponent', () => {
  let component: EventsCombineFormComponent;
  let fixture: ComponentFixture<EventsCombineFormComponent>;

  beforeEach(async(() => {
    TestBed.configureTestingModule({
      declarations: [ EventsCombineFormComponent ]
    })
    .compileComponents();
  }));

  beforeEach(() => {
    fixture = TestBed.createComponent(EventsCombineFormComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
