import { async, ComponentFixture, TestBed } from '@angular/core/testing';

import { AlarmRecordsComponent } from './alarm-records.component';

describe('AlarmRecordsComponent', () => {
  let component: AlarmRecordsComponent;
  let fixture: ComponentFixture<AlarmRecordsComponent>;

  beforeEach(async(() => {
    TestBed.configureTestingModule({
      declarations: [ AlarmRecordsComponent ]
    })
    .compileComponents();
  }));

  beforeEach(() => {
    fixture = TestBed.createComponent(AlarmRecordsComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
