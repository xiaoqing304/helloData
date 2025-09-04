import { async, ComponentFixture, TestBed } from '@angular/core/testing';

import { ExplorePathComponent } from './explore-path.component';

describe('ExplorePathComponent', () => {
  let component: ExplorePathComponent;
  let fixture: ComponentFixture<ExplorePathComponent>;

  beforeEach(async(() => {
    TestBed.configureTestingModule({
      declarations: [ ExplorePathComponent ]
    })
    .compileComponents();
  }));

  beforeEach(() => {
    fixture = TestBed.createComponent(ExplorePathComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
