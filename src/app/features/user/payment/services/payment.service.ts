import { HttpClient } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { Observable } from 'rxjs';

import { environment } from '../../../../../environments/environment';

import {
  PaymentCheckoutResponse,
  PaymentStatusResponse,
} from '../models/payment.model';

@Injectable({
  providedIn: 'root',
})
export class PaymentService {
  private readonly http = inject(HttpClient);

  createCheckout(
    bookingId: number
  ): Observable<PaymentCheckoutResponse> {
    return this.http.post<PaymentCheckoutResponse>(
      `${environment.apiBaseUrl}/payments/${bookingId}/checkout`,
      {}
    );
  }

  getPaymentStatus(
    bookingId: number
  ): Observable<PaymentStatusResponse> {
    return this.http.get<PaymentStatusResponse>(
      `${environment.apiBaseUrl}/payments/${bookingId}`
    );
  }
}