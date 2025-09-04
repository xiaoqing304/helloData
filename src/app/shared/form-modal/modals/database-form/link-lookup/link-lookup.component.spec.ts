import { async, ComponentFixture, TestBed } from '@angular/core/testing';

import { LinkLookupComponent } from './link-lookup.component';

describe('LinkLookupComponent', () => {
  let component: LinkLookupComponent;
  let fixture: ComponentFixture<LinkLookupComponent>;

  beforeEach(async(() => {
    TestBed.configureTestingModule({
      declarations: [ LinkLookupComponent ]
    })
    .compileComponents();
  }));

  beforeEach(() => {
    fixture = TestBed.createComponent(LinkLookupComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
