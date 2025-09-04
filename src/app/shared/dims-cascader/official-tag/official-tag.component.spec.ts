import { async, ComponentFixture, TestBed } from '@angular/core/testing';

import { OfficialTagComponent } from './official-tag.component';

describe('OfficialTagComponent', () => {
  let component: OfficialTagComponent;
  let fixture: ComponentFixture<OfficialTagComponent>;

  beforeEach(async(() => {
    TestBed.configureTestingModule({
      declarations: [ OfficialTagComponent ]
    })
    .compileComponents();
  }));

  beforeEach(() => {
    fixture = TestBed.createComponent(OfficialTagComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
