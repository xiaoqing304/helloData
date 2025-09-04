import { async, ComponentFixture, TestBed } from '@angular/core/testing';

import { FunnelTableComponent } from './funnel-table.component';

describe('FunnelTableComponent', () => {
  let component: FunnelTableComponent;
  let fixture: ComponentFixture<FunnelTableComponent>;

  beforeEach(async(() => {
    TestBed.configureTestingModule({
      declarations: [ FunnelTableComponent ]
    })
    .compileComponents();
  }));

  beforeEach(() => {
    fixture = TestBed.createComponent(FunnelTableComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
