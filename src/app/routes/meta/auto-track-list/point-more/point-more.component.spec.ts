import { async, ComponentFixture, TestBed } from '@angular/core/testing';

import { PointMoreComponent } from './point-more.component';

describe('PointMoreComponent', () => {
  let component: PointMoreComponent;
  let fixture: ComponentFixture<PointMoreComponent>;

  beforeEach(async(() => {
    TestBed.configureTestingModule({
      declarations: [ PointMoreComponent ]
    })
    .compileComponents();
  }));

  beforeEach(() => {
    fixture = TestBed.createComponent(PointMoreComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
