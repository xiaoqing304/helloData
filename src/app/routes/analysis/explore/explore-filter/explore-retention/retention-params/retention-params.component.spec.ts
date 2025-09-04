import { async, ComponentFixture, TestBed } from '@angular/core/testing';

import { RetentionParamsComponent } from './retention-params.component';

describe('RetentionParamsComponent', () => {
  let component: RetentionParamsComponent;
  let fixture: ComponentFixture<RetentionParamsComponent>;

  beforeEach(async(() => {
    TestBed.configureTestingModule({
      declarations: [ RetentionParamsComponent ]
    })
    .compileComponents();
  }));

  beforeEach(() => {
    fixture = TestBed.createComponent(RetentionParamsComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
