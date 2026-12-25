export interface IDomainEvent {
  readonly occurredOnUtc: Date;
  readonly eventName: string;
}

export abstract class AggregateRoot {
  private readonly _domainEvents: IDomainEvent[] = [];

  protected recordEvent(event: IDomainEvent): void {
    this._domainEvents.push(event);
  }

  public pullDomainEvents(): readonly IDomainEvent[] {
    const events = [...this._domainEvents];
    this._domainEvents.length = 0;
    return events;
  }

  public clearDomainEvents(): void {
    this._domainEvents.length = 0;
  }
}
