import { async, ComponentFixture, TestBed } from '@angular/core/testing';

import { TopPathListComponent } from './top-path-list.component';

describe('TopPathListComponent', () => {
  let component: TopPathListComponent;
  let fixture: ComponentFixture<TopPathListComponent>;

  beforeEach(async(() => {
    TestBed.configureTestingModule({
      declarations: [ TopPathListComponent ]
    })
    .compileComponents();
  }));

  beforeEach(() => {
    fixture = TestBed.createComponent(TopPathListComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
