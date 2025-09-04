import { TestBed } from '@angular/core/testing';

import { DashboardHistoryService } from './dashboard-history.service';

describe('DashboardHistoryService', () => {
  let service: DashboardHistoryService;

  beforeEach(() => {
    TestBed.configureTestingModule({});
    service = TestBed.inject(DashboardHistoryService);
  });

  it('should be created', () => {
    expect(service).toBeTruthy();
  });
});
