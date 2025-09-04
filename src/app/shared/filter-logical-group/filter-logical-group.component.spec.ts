import { async, ComponentFixture, TestBed } from '@angular/core/testing';

import { FilterLogicalGroupComponent } from './filter-logical-group.component';

describe('FilterLogicalGroupComponent', () => {
  let component: FilterLogicalGroupComponent;
  let fixture: ComponentFixture<FilterLogicalGroupComponent>;

  beforeEach(async(() => {
    TestBed.configureTestingModule({
      declarations: [ FilterLogicalGroupComponent ]
    })
    .compileComponents();
  }));

  beforeEach(() => {
    fixture = TestBed.createComponent(FilterLogicalGroupComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
