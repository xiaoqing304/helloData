import { async, ComponentFixture, TestBed } from '@angular/core/testing';

import { MultiNumberInputComponent } from './multi-number-input.component';

describe('MultiNumberInputComponent', () => {
  let component: MultiNumberInputComponent;
  let fixture: ComponentFixture<MultiNumberInputComponent>;

  beforeEach(async(() => {
    TestBed.configureTestingModule({
      declarations: [ MultiNumberInputComponent ]
    })
    .compileComponents();
  }));

  beforeEach(() => {
    fixture = TestBed.createComponent(MultiNumberInputComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
