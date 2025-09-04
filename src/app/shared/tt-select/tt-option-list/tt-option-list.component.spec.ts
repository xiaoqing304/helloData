import { async, ComponentFixture, TestBed } from '@angular/core/testing';

import { TtOptionListComponent } from './tt-option-list.component';

describe('TtOptionListComponent', () => {
  let component: TtOptionListComponent;
  let fixture: ComponentFixture<TtOptionListComponent>;

  beforeEach(async(() => {
    TestBed.configureTestingModule({
      declarations: [ TtOptionListComponent ]
    })
    .compileComponents();
  }));

  beforeEach(() => {
    fixture = TestBed.createComponent(TtOptionListComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
