import { async, ComponentFixture, TestBed } from '@angular/core/testing';

import { CorrelationListComponent } from './correlation-list.component';

describe('CorrelationListComponent', () => {
  let component: CorrelationListComponent;
  let fixture: ComponentFixture<CorrelationListComponent>;

  beforeEach(async(() => {
    TestBed.configureTestingModule({
      declarations: [ CorrelationListComponent ]
    })
    .compileComponents();
  }));

  beforeEach(() => {
    fixture = TestBed.createComponent(CorrelationListComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
