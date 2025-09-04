import { async, ComponentFixture, TestBed } from '@angular/core/testing';

import { ExploreJumpComponent } from './explore-jump.component';

describe('ExploreJumpComponent', () => {
  let component: ExploreJumpComponent;
  let fixture: ComponentFixture<ExploreJumpComponent>;

  beforeEach(async(() => {
    TestBed.configureTestingModule({
      declarations: [ ExploreJumpComponent ]
    })
    .compileComponents();
  }));

  beforeEach(() => {
    fixture = TestBed.createComponent(ExploreJumpComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
