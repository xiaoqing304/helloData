import { async, ComponentFixture, TestBed } from '@angular/core/testing';

import { DimBroadcastFormGroupComponent } from './dim-broadcast-form-group.component';

describe('DimBroadcastFormGroupComponent', () => {
  let component: DimBroadcastFormGroupComponent;
  let fixture: ComponentFixture<DimBroadcastFormGroupComponent>;

  beforeEach(async(() => {
    TestBed.configureTestingModule({
      declarations: [ DimBroadcastFormGroupComponent ]
    })
    .compileComponents();
  }));

  beforeEach(() => {
    fixture = TestBed.createComponent(DimBroadcastFormGroupComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
