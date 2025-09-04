import { async, ComponentFixture, TestBed } from '@angular/core/testing';

import { TimeCompareSelectComponent } from './time-compare-select.component';

describe('TimeCompareSelectComponent', () => {
  let component: TimeCompareSelectComponent;
  let fixture: ComponentFixture<TimeCompareSelectComponent>;

  beforeEach(async(() => {
    TestBed.configureTestingModule({
      declarations: [ TimeCompareSelectComponent ]
    })
    .compileComponents();
  }));

  beforeEach(() => {
    fixture = TestBed.createComponent(TimeCompareSelectComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
