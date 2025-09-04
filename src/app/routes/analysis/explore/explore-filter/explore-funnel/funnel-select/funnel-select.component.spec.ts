import { async, ComponentFixture, TestBed } from '@angular/core/testing';

import { FunnelSelectComponent } from './funnel-select.component';

describe('FunnelSelectComponent', () => {
  let component: FunnelSelectComponent;
  let fixture: ComponentFixture<FunnelSelectComponent>;

  beforeEach(async(() => {
    TestBed.configureTestingModule({
      declarations: [ FunnelSelectComponent ]
    })
    .compileComponents();
  }));

  beforeEach(() => {
    fixture = TestBed.createComponent(FunnelSelectComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
