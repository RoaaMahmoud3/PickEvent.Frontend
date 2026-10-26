import { DatePipe } from '@angular/common';
import { Component, input, output } from '@angular/core';
import { LucideTrash2 } from '@lucide/angular';
import { BasketItemResponse } from '../../models/basket.model';

import { getImageUrl, handleImageError  } from '../../../../../shared/helpers/image-url.helper';

@Component({
  selector: 'app-basket-item',
  standalone: true,
  imports: [DatePipe, LucideTrash2],
  templateUrl: './basket-item.component.html',
  styleUrl: './basket-item.component.css',
})
export class BasketItemComponent {
  readonly item = input.required<BasketItemResponse>();
  readonly remove = output<string>();
  readonly quantityChange = output<number>();
  readonly getImageUrl = getImageUrl;
  readonly handleImageError = handleImageError;

  onRemove(): void {
    this.remove.emit(this.item().itemId);
  }

  increaseQuantity(): void {
    const item = this.item();

    if (item.quantity >= item.maximumQuantity) {
      return;
    }

    this.quantityChange.emit(item.quantity + 1);
  }

  decreaseQuantity(): void {
    const item = this.item();

    if (item.quantity <= item.minimumQuantity) {
      return;
    }

    this.quantityChange.emit(item.quantity - 1);
  }
}
