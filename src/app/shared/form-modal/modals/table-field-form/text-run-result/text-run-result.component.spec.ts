import { async, ComponentFixture, TestBed } from '@angular/core/testing';

import { TextRunResultComponent } from './text-run-result.component';

describe('TextRunResultComponent', () => {
  let component: TextRunResultComponent;
  let fixture: ComponentFixture<TextRunResultComponent>;

  beforeEach(async(() => {
    TestBed.configureTestingModule({
      declarations: [ TextRunResultComponent ]
    })
    .compileComponents();
  }));

  beforeEach(() => {
    fixture = TestBed.createComponent(TextRunResultComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
