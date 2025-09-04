import { async, ComponentFixture, TestBed } from '@angular/core/testing';

import { AutoTrackSelectorComponent } from './auto-track-selector.component';

describe('AutoTrackSelectorComponent', () => {
  let component: AutoTrackSelectorComponent;
  let fixture: ComponentFixture<AutoTrackSelectorComponent>;

  beforeEach(async(() => {
    TestBed.configureTestingModule({
      declarations: [ AutoTrackSelectorComponent ]
    })
    .compileComponents();
  }));

  beforeEach(() => {
    fixture = TestBed.createComponent(AutoTrackSelectorComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
