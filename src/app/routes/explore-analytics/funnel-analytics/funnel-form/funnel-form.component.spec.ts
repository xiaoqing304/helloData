import { async, ComponentFixture, TestBed } from '@angular/core/testing';

import { FunnelFormComponent } from './funnel-form.component';

describe('FunnelFormComponent', () => {
  let component: FunnelFormComponent;
  let fixture: ComponentFixture<FunnelFormComponent>;

  beforeEach(async(() => {
    TestBed.configureTestingModule({
      declarations: [ FunnelFormComponent ]
    })
    .compileComponents();
  }));

  beforeEach(() => {
    fixture = TestBed.createComponent(FunnelFormComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
