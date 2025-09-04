import { async, ComponentFixture, TestBed } from '@angular/core/testing';

import { ActorKeySelectComponent } from './actor-key-select.component';

describe('ActorKeySelectComponent', () => {
  let component: ActorKeySelectComponent;
  let fixture: ComponentFixture<ActorKeySelectComponent>;

  beforeEach(async(() => {
    TestBed.configureTestingModule({
      declarations: [ ActorKeySelectComponent ]
    })
    .compileComponents();
  }));

  beforeEach(() => {
    fixture = TestBed.createComponent(ActorKeySelectComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
