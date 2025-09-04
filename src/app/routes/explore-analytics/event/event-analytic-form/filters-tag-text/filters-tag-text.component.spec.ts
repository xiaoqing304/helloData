import { async, ComponentFixture, TestBed } from '@angular/core/testing';

import { FiltersTagTextComponent } from './filters-tag-text.component';

describe('FiltersTagTextComponent', () => {
  let component: FiltersTagTextComponent;
  let fixture: ComponentFixture<FiltersTagTextComponent>;

  beforeEach(async(() => {
    TestBed.configureTestingModule({
      declarations: [ FiltersTagTextComponent ]
    })
    .compileComponents();
  }));

  beforeEach(() => {
    fixture = TestBed.createComponent(FiltersTagTextComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
