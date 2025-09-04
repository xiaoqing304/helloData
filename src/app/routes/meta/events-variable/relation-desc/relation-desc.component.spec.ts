import { async, ComponentFixture, TestBed } from '@angular/core/testing';

import { RelationDescComponent } from './relation-desc.component';

describe('RelationDescComponent', () => {
  let component: RelationDescComponent;
  let fixture: ComponentFixture<RelationDescComponent>;

  beforeEach(async(() => {
    TestBed.configureTestingModule({
      declarations: [ RelationDescComponent ]
    })
    .compileComponents();
  }));

  beforeEach(() => {
    fixture = TestBed.createComponent(RelationDescComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
