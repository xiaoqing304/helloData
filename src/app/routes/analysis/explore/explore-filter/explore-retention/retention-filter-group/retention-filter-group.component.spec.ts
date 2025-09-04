import { async, ComponentFixture, TestBed } from '@angular/core/testing';

import { RetentionFilterGroupComponent } from './retention-filter-group.component';

describe('RetentionFilterGroupComponent', () => {
  let component: RetentionFilterGroupComponent;
  let fixture: ComponentFixture<RetentionFilterGroupComponent>;

  beforeEach(async(() => {
    TestBed.configureTestingModule({
      declarations: [ RetentionFilterGroupComponent ]
    })
    .compileComponents();
  }));

  beforeEach(() => {
    fixture = TestBed.createComponent(RetentionFilterGroupComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
