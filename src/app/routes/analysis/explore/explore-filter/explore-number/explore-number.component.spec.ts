import { async, ComponentFixture, TestBed } from '@angular/core/testing';

import { ExploreNumberComponent } from './explore-number.component';

describe('ExploreNumberComponent', () => {
  let component: ExploreNumberComponent;
  let fixture: ComponentFixture<ExploreNumberComponent>;

  beforeEach(async(() => {
    TestBed.configureTestingModule({
      declarations: [ ExploreNumberComponent ]
    })
    .compileComponents();
  }));

  beforeEach(() => {
    fixture = TestBed.createComponent(ExploreNumberComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
