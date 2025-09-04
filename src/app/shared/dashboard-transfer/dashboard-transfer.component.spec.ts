import { async, ComponentFixture, TestBed } from '@angular/core/testing';

import { DashboardTransferComponent } from './dashboard-transfer.component';

describe('DashboardTransferComponent', () => {
  let component: DashboardTransferComponent;
  let fixture: ComponentFixture<DashboardTransferComponent>;

  beforeEach(async(() => {
    TestBed.configureTestingModule({
      declarations: [ DashboardTransferComponent ]
    })
    .compileComponents();
  }));

  beforeEach(() => {
    fixture = TestBed.createComponent(DashboardTransferComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
