import { async, ComponentFixture, TestBed } from '@angular/core/testing';

import { RetentionMatrixComponent } from './retention-matrix.component';

describe('RetentionMatrixComponent', () => {
  let component: RetentionMatrixComponent;
  let fixture: ComponentFixture<RetentionMatrixComponent>;

  beforeEach(async(() => {
    TestBed.configureTestingModule({
      declarations: [ RetentionMatrixComponent ]
    })
    .compileComponents();
  }));

  beforeEach(() => {
    fixture = TestBed.createComponent(RetentionMatrixComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
