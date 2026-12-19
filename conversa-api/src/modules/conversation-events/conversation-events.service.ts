import { Injectable } from '@nestjs/common';
import { Observable, Subject, filter } from 'rxjs';

export interface ConversationEvent {
  conversationId: string;
  type: string;
  data: string | object;
  id?: string;
}

@Injectable()
export class ConversationEventsService {
  private readonly eventsSubject = new Subject<ConversationEvent>();

  publish(event: ConversationEvent): void {
    this.eventsSubject.next(event);
  }

  subscribe(conversationId: string): Observable<ConversationEvent> {
    return this.eventsSubject
      .asObservable()
      .pipe(filter((event) => event.conversationId === conversationId));
  }
}
