export interface ActionLock {
  current: boolean;
}

export function acquirePaymentActionLock(lock: ActionLock): boolean {
  if (lock.current) return false;
  lock.current = true;
  return true;
}

export function releasePaymentActionLock(lock: ActionLock): void {
  lock.current = false;
}
