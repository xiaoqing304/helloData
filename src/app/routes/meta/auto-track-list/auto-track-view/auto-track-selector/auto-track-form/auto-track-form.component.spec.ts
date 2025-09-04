import { async, ComponentFixture, TestBed } from '@angular/core/testing';

import { AutoTrackFormComponent } from './auto-track-form.component';

describe('AutoTrackFormComponent', () => {
  let component: AutoTrackFormComponent;
  let fixture: ComponentFixture<AutoTrackFormComponent>;

  beforeEach(async(() => {
    TestBed.configureTestingModule({
      declarations: [ AutoTrackFormComponent ]
    })
    .compileComponents();
  }));

  beforeEach(() => {
    fixture = TestBed.createComponent(AutoTrackFormComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
