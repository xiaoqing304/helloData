import { async, ComponentFixture, TestBed } from '@angular/core/testing';

import { ExploreChartComponent } from './explore-chart.component';

describe('ExploreChartComponent', () => {
  let component: ExploreChartComponent;
  let fixture: ComponentFixture<ExploreChartComponent>;

  beforeEach(async(() => {
    TestBed.configureTestingModule({
      declarations: [ ExploreChartComponent ]
    })
    .compileComponents();
  }));

  beforeEach(() => {
    fixture = TestBed.createComponent(ExploreChartComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
