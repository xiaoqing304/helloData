import { async, ComponentFixture, TestBed } from '@angular/core/testing';

import { TransferListViewComponent } from './transfer-list-view.component';

describe('TransferListViewComponent', () => {
  let component: TransferListViewComponent;
  let fixture: ComponentFixture<TransferListViewComponent>;

  beforeEach(async(() => {
    TestBed.configureTestingModule({
      declarations: [ TransferListViewComponent ]
    })
    .compileComponents();
  }));

  beforeEach(() => {
    fixture = TestBed.createComponent(TransferListViewComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
