import { async, ComponentFixture, TestBed } from '@angular/core/testing';

import { FunnelManagerComponent } from './funnel-manager.component';

describe('FunnelManagerComponent', () => {
  let component: FunnelManagerComponent;
  let fixture: ComponentFixture<FunnelManagerComponent>;

  beforeEach(async(() => {
    TestBed.configureTestingModule({
      declarations: [ FunnelManagerComponent ]
    })
    .compileComponents();
  }));

  beforeEach(() => {
    fixture = TestBed.createComponent(FunnelManagerComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
