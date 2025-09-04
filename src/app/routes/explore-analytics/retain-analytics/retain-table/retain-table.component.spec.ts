import { async, ComponentFixture, TestBed } from '@angular/core/testing';

import { RetainTableComponent } from './retain-table.component';

describe('RetainTableComponent', () => {
  let component: RetainTableComponent;
  let fixture: ComponentFixture<RetainTableComponent>;

  beforeEach(async(() => {
    TestBed.configureTestingModule({
      declarations: [ RetainTableComponent ]
    })
    .compileComponents();
  }));

  beforeEach(() => {
    fixture = TestBed.createComponent(RetainTableComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
