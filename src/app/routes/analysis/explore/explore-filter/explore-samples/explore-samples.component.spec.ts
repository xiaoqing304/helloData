import { async, ComponentFixture, TestBed } from '@angular/core/testing';

import { ExploreSamplesComponent } from './explore-samples.component';

describe('ExploreSamplesComponent', () => {
  let component: ExploreSamplesComponent;
  let fixture: ComponentFixture<ExploreSamplesComponent>;

  beforeEach(async(() => {
    TestBed.configureTestingModule({
      declarations: [ ExploreSamplesComponent ]
    })
    .compileComponents();
  }));

  beforeEach(() => {
    fixture = TestBed.createComponent(ExploreSamplesComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
