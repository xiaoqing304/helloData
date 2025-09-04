import { async, ComponentFixture, TestBed } from '@angular/core/testing';

import { ExploreFunnelComponent } from './explore-funnel.component';

describe('ExploreFunnelComponent', () => {
  let component: ExploreFunnelComponent;
  let fixture: ComponentFixture<ExploreFunnelComponent>;

  beforeEach(async(() => {
    TestBed.configureTestingModule({
      declarations: [ ExploreFunnelComponent ]
    })
    .compileComponents();
  }));

  beforeEach(() => {
    fixture = TestBed.createComponent(ExploreFunnelComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
