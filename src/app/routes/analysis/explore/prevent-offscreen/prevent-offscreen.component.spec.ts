import { async, ComponentFixture, TestBed } from '@angular/core/testing';

import { PreventOffscreenComponent } from './prevent-offscreen.component';

describe('PreventOffscreenComponent', () => {
  let component: PreventOffscreenComponent;
  let fixture: ComponentFixture<PreventOffscreenComponent>;

  beforeEach(async(() => {
    TestBed.configureTestingModule({
      declarations: [ PreventOffscreenComponent ]
    })
    .compileComponents();
  }));

  beforeEach(() => {
    fixture = TestBed.createComponent(PreventOffscreenComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
