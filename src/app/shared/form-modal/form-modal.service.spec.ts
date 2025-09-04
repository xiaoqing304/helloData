import { TestBed } from '@angular/core/testing';

import { FormModalService } from './form-modal.service';

describe('FormModalService', () => {
  beforeEach(() => TestBed.configureTestingModule({}));

  it('should be created', () => {
    const service: FormModalService = TestBed.get(FormModalService);
    expect(service).toBeTruthy();
  });
});
