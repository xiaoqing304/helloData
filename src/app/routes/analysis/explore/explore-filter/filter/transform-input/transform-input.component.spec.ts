import { async, ComponentFixture, TestBed } from '@angular/core/testing';

import { TransformInputComponent } from './transform-input.component';

describe('TransformInputComponent', () => {
  let component: TransformInputComponent;
  let fixture: ComponentFixture<TransformInputComponent>;

  beforeEach(async(() => {
    TestBed.configureTestingModule({
      declarations: [ TransformInputComponent ]
    })
    .compileComponents();
  }));

  beforeEach(() => {
    fixture = TestBed.createComponent(TransformInputComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
