import { async, ComponentFixture, TestBed } from '@angular/core/testing';

import { ExamOrderDetailComponent } from './exam-order-detail.component';

describe('ExamOrderDetailComponent', () => {
  let component: ExamOrderDetailComponent;
  let fixture: ComponentFixture<ExamOrderDetailComponent>;

  beforeEach(async(() => {
    TestBed.configureTestingModule({
      declarations: [ ExamOrderDetailComponent ]
    })
    .compileComponents();
  }));

  beforeEach(() => {
    fixture = TestBed.createComponent(ExamOrderDetailComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
