import { async, ComponentFixture, TestBed } from '@angular/core/testing';

import { PredefinedDimensionComponent } from './predefined-dimension.component';

describe('PredefinedDimensionComponent', () => {
  let component: PredefinedDimensionComponent;
  let fixture: ComponentFixture<PredefinedDimensionComponent>;

  beforeEach(async(() => {
    TestBed.configureTestingModule({
      declarations: [ PredefinedDimensionComponent ]
    })
    .compileComponents();
  }));

  beforeEach(() => {
    fixture = TestBed.createComponent(PredefinedDimensionComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
