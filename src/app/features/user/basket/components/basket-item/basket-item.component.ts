import { Component, EventEmitter, Input, Output } from '@angular/core';

import { DatePipe } from '@angular/common';

import { BasketItemResponse } from '../../models/basket.model';

@Component({
  selector: 'app-basket-item',
  standalone: true,
  imports: [DatePipe],
  templateUrl: './basket-item.component.html',
  styleUrl: './basket-item.component.css',
})
export class BasketItemComponent {
  @Input({ required: true })
  item!: BasketItemResponse;

  @Output()
  remove = new EventEmitter<string>();

  @Output()
  quantityChange = new EventEmitter<number>();

  onRemove(): void {
    this.remove.emit(this.item.itemId);
  }

  increaseQuantity(): void {
    if (this.item.quantity >= this.item.availableQuantity) {
      return;
    }

    this.quantityChange.emit(this.item.quantity + 1);
  }

  decreaseQuantity(): void {
    if (this.item.quantity <= 1) {
      return;
    }

    this.quantityChange.emit(this.item.quantity - 1);
  }
}
