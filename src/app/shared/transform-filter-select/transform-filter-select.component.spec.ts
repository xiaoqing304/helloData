import { async, ComponentFixture, TestBed } from '@angular/core/testing';

import { TransformFilterSelectComponent } from './transform-filter-select.component';

describe('TransformFilterSelectComponent', () => {
  let component: TransformFilterSelectComponent;
  let fixture: ComponentFixture<TransformFilterSelectComponent>;

  beforeEach(async(() => {
    TestBed.configureTestingModule({
      declarations: [ TransformFilterSelectComponent ]
    })
    .compileComponents();
  }));

  beforeEach(() => {
    fixture = TestBed.createComponent(TransformFilterSelectComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
