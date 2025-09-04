import { async, ComponentFixture, TestBed } from '@angular/core/testing';

import { FiltersFormArrayComponent } from './filters-form-array.component';

describe('FiltersFormArrayComponent', () => {
  let component: FiltersFormArrayComponent;
  let fixture: ComponentFixture<FiltersFormArrayComponent>;

  beforeEach(async(() => {
    TestBed.configureTestingModule({
      declarations: [ FiltersFormArrayComponent ]
    })
    .compileComponents();
  }));

  beforeEach(() => {
    fixture = TestBed.createComponent(FiltersFormArrayComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
