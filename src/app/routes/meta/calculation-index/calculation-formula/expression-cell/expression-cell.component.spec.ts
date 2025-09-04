import { async, ComponentFixture, TestBed } from '@angular/core/testing';

import { ExpressionCellComponent } from './expression-cell.component';

describe('ExpressionCellComponent', () => {
  let component: ExpressionCellComponent;
  let fixture: ComponentFixture<ExpressionCellComponent>;

  beforeEach(async(() => {
    TestBed.configureTestingModule({
      declarations: [ ExpressionCellComponent ]
    })
    .compileComponents();
  }));

  beforeEach(() => {
    fixture = TestBed.createComponent(ExpressionCellComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
