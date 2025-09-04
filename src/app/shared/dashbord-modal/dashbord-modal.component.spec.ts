import { async, ComponentFixture, TestBed } from '@angular/core/testing';

import { DashbordModalComponent } from './dashbord-modal.component';

describe('DashbordModalComponent', () => {
  let component: DashbordModalComponent;
  let fixture: ComponentFixture<DashbordModalComponent>;

  beforeEach(async(() => {
    TestBed.configureTestingModule({
      declarations: [ DashbordModalComponent ]
    })
    .compileComponents();
  }));

  beforeEach(() => {
    fixture = TestBed.createComponent(DashbordModalComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
