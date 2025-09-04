import { async, ComponentFixture, TestBed } from '@angular/core/testing';

import { UltimateFilterComponent } from './ultimate-filter.component';

describe('UltimateFilterComponent', () => {
  let component: UltimateFilterComponent;
  let fixture: ComponentFixture<UltimateFilterComponent>;

  beforeEach(async(() => {
    TestBed.configureTestingModule({
      declarations: [ UltimateFilterComponent ]
    })
    .compileComponents();
  }));

  beforeEach(() => {
    fixture = TestBed.createComponent(UltimateFilterComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
