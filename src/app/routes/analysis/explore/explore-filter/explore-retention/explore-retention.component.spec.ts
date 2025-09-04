import { async, ComponentFixture, TestBed } from '@angular/core/testing';

import { ExploreRetentionComponent } from './explore-retention.component';

describe('ExploreRetentionComponent', () => {
  let component: ExploreRetentionComponent;
  let fixture: ComponentFixture<ExploreRetentionComponent>;

  beforeEach(async(() => {
    TestBed.configureTestingModule({
      declarations: [ ExploreRetentionComponent ]
    })
    .compileComponents();
  }));

  beforeEach(() => {
    fixture = TestBed.createComponent(ExploreRetentionComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
