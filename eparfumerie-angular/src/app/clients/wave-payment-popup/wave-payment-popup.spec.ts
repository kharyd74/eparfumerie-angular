import { ComponentFixture, TestBed } from '@angular/core/testing';

import { WavePaymentPopup } from './wave-payment-popup';

describe('WavePaymentPopup', () => {
  let component: WavePaymentPopup;
  let fixture: ComponentFixture<WavePaymentPopup>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [WavePaymentPopup]
    })
    .compileComponents();

    fixture = TestBed.createComponent(WavePaymentPopup);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
