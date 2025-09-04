import { async, ComponentFixture, TestBed } from '@angular/core/testing';

import { LocationReloadComponent } from './location-reload.component';

describe('LocationReloadComponent', () => {
  let component: LocationReloadComponent;
  let fixture: ComponentFixture<LocationReloadComponent>;

  beforeEach(async(() => {
    TestBed.configureTestingModule({
      declarations: [ LocationReloadComponent ]
    })
    .compileComponents();
  }));

  beforeEach(() => {
    fixture = TestBed.createComponent(LocationReloadComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
