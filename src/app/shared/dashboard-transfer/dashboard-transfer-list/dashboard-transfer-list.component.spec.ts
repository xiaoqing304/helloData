import { async, ComponentFixture, TestBed } from '@angular/core/testing';

import { DashboardTransferListComponent } from './dashboard-transfer-list.component';

describe('DashboardTransferListComponent', () => {
  let component: DashboardTransferListComponent;
  let fixture: ComponentFixture<DashboardTransferListComponent>;

  beforeEach(async(() => {
    TestBed.configureTestingModule({
      declarations: [ DashboardTransferListComponent ]
    })
    .compileComponents();
  }));

  beforeEach(() => {
    fixture = TestBed.createComponent(DashboardTransferListComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
