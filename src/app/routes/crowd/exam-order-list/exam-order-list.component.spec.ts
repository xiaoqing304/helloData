import { async, ComponentFixture, TestBed } from '@angular/core/testing';

import { ExamOrderListComponent } from './exam-order-list.component';

describe('ExamOrderListComponent', () => {
  let component: ExamOrderListComponent;
  let fixture: ComponentFixture<ExamOrderListComponent>;

  beforeEach(async(() => {
    TestBed.configureTestingModule({
      declarations: [ ExamOrderListComponent ]
    })
    .compileComponents();
  }));

  beforeEach(() => {
    fixture = TestBed.createComponent(ExamOrderListComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
