import { async, ComponentFixture, TestBed } from '@angular/core/testing';

import { FilterValuesSelectComponent } from './filter-values-select.component';

describe('FilterValuesSelectComponent', () => {
  let component: FilterValuesSelectComponent;
  let fixture: ComponentFixture<FilterValuesSelectComponent>;

  beforeEach(async(() => {
    TestBed.configureTestingModule({
      declarations: [ FilterValuesSelectComponent ]
    })
    .compileComponents();
  }));

  beforeEach(() => {
    fixture = TestBed.createComponent(FilterValuesSelectComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
