import { async, ComponentFixture, TestBed } from '@angular/core/testing';

import { FunnelEditModalComponent } from './funnel-edit-modal.component';

describe('FunnelEditModalComponent', () => {
  let component: FunnelEditModalComponent;
  let fixture: ComponentFixture<FunnelEditModalComponent>;

  beforeEach(async(() => {
    TestBed.configureTestingModule({
      declarations: [ FunnelEditModalComponent ]
    })
    .compileComponents();
  }));

  beforeEach(() => {
    fixture = TestBed.createComponent(FunnelEditModalComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
