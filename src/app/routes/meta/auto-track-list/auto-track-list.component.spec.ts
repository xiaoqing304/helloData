import { async, ComponentFixture, TestBed } from '@angular/core/testing';

import { AutoTrackListComponent } from './auto-track-list.component';

describe('AutoTrackListComponent', () => {
  let component: AutoTrackListComponent;
  let fixture: ComponentFixture<AutoTrackListComponent>;

  beforeEach(async(() => {
    TestBed.configureTestingModule({
      declarations: [ AutoTrackListComponent ]
    })
    .compileComponents();
  }));

  beforeEach(() => {
    fixture = TestBed.createComponent(AutoTrackListComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
