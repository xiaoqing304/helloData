import { async, ComponentFixture, TestBed } from '@angular/core/testing';

import { AutoTrackViewComponent } from './auto-track-view.component';

describe('AutoTrackViewComponent', () => {
  let component: AutoTrackViewComponent;
  let fixture: ComponentFixture<AutoTrackViewComponent>;

  beforeEach(async(() => {
    TestBed.configureTestingModule({
      declarations: [ AutoTrackViewComponent ]
    })
    .compileComponents();
  }));

  beforeEach(() => {
    fixture = TestBed.createComponent(AutoTrackViewComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
