import { async, ComponentFixture, TestBed } from '@angular/core/testing';

import { ExploreTimeComponent } from './explore-time.component';

describe('ExploreTimeComponent', () => {
  let component: ExploreTimeComponent;
  let fixture: ComponentFixture<ExploreTimeComponent>;

  beforeEach(async(() => {
    TestBed.configureTestingModule({
      declarations: [ ExploreTimeComponent ]
    })
    .compileComponents();
  }));

  beforeEach(() => {
    fixture = TestBed.createComponent(ExploreTimeComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
