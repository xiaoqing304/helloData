import { async, ComponentFixture, TestBed } from '@angular/core/testing';

import { MetricEditModalComponent } from './metric-edit-modal.component';

describe('MetricEditModalComponent', () => {
  let component: MetricEditModalComponent;
  let fixture: ComponentFixture<MetricEditModalComponent>;

  beforeEach(async(() => {
    TestBed.configureTestingModule({
      declarations: [ MetricEditModalComponent ]
    })
    .compileComponents();
  }));

  beforeEach(() => {
    fixture = TestBed.createComponent(MetricEditModalComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
