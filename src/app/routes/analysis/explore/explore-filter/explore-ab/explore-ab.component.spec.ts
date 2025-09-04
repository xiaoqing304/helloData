import { async, ComponentFixture, TestBed } from '@angular/core/testing';

import { ExploreAbComponent } from './explore-ab.component';

describe('ExploreAbComponent', () => {
  let component: ExploreAbComponent;
  let fixture: ComponentFixture<ExploreAbComponent>;

  beforeEach(async(() => {
    TestBed.configureTestingModule({
      declarations: [ ExploreAbComponent ]
    })
    .compileComponents();
  }));

  beforeEach(() => {
    fixture = TestBed.createComponent(ExploreAbComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
