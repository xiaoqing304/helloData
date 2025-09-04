import { async, ComponentFixture, TestBed } from '@angular/core/testing';

import { TrackValidateComponent } from './track-validate.component';

describe('TrackValidateComponent', () => {
  let component: TrackValidateComponent;
  let fixture: ComponentFixture<TrackValidateComponent>;

  beforeEach(async(() => {
    TestBed.configureTestingModule({
      declarations: [ TrackValidateComponent ]
    })
    .compileComponents();
  }));

  beforeEach(() => {
    fixture = TestBed.createComponent(TrackValidateComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
