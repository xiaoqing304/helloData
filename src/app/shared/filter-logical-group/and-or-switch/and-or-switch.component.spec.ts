import { async, ComponentFixture, TestBed } from '@angular/core/testing';

import { AndOrSwitchComponent } from './and-or-switch.component';

describe('AndOrSwitchComponent', () => {
  let component: AndOrSwitchComponent;
  let fixture: ComponentFixture<AndOrSwitchComponent>;

  beforeEach(async(() => {
    TestBed.configureTestingModule({
      declarations: [ AndOrSwitchComponent ]
    })
    .compileComponents();
  }));

  beforeEach(() => {
    fixture = TestBed.createComponent(AndOrSwitchComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
