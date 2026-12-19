export interface ConnectedEventData {
  conversationId: string;
}

/**
 * Eventهای SSE که backend فعلی می‌فرستد:
 * - connected: از startWith در controller
 * - بقیه: از ConversationEventsService.publish()
 *   ساختار data بستگی به producer دارد (string | object).
 */
export type ConversationSseEvent =
  | { type: 'connected'; data: ConnectedEventData; id?: string }
  | { type: string; data: unknown; id?: string };