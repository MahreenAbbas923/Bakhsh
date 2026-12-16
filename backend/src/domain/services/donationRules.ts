import { DomainError } from '../errors/DomainError.js';
export function assertDonationCanAllocate(quantity: number, available: number, expiresAt: Date, at = new Date()) {
  if (!Number.isFinite(quantity) || quantity <= 0) throw new DomainError('Quantity must be greater than zero');
  if (quantity > available) throw new DomainError('Allocation exceeds available quantity');
  if (expiresAt <= at) throw new DomainError('Expired donations cannot be allocated');
}
export function assertCapacity(requested: number, capacity: number) {
  if (requested > capacity) throw new DomainError('NGO receiving capacity exceeded');
}
export function assertDeliveryConfirmation(completed: boolean, delivered: boolean) {
  if (completed && !delivered) throw new DomainError('Completed rescue requires delivery confirmation');
}
export function assertQrUnused(consumedAt: Date | null) {
  if (consumedAt !== null) throw new DomainError('QR token has already been used');
}