import { async, ComponentFixture, TestBed } from '@angular/core/testing';

import { RetainFormComponent } from './retain-form.component';

describe('RetainFormComponent', () => {
  let component: RetainFormComponent;
  let fixture: ComponentFixture<RetainFormComponent>;

  beforeEach(async(() => {
    TestBed.configureTestingModule({
      declarations: [ RetainFormComponent ]
    })
    .compileComponents();
  }));

  beforeEach(() => {
    fixture = TestBed.createComponent(RetainFormComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
