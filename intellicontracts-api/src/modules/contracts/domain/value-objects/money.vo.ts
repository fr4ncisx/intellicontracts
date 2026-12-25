import { DomainException } from "../exceptions/domain.exception";

export class InvalidMoneyAmountException extends DomainException {
  constructor(amount: number) {
    super(
      `Invalid money amount: ${amount}. Amount must be a non-negative finite number.`,
      "INVALID_MONEY_AMOUNT",
    );
  }
}

export class InvalidCurrencyCodeException extends DomainException {
  constructor(currency: string) {
    super(
      `Unsupported or invalid ISO-4217 currency code: ${currency}`,
      "INVALID_CURRENCY_CODE",
    );
  }
}

export const SUPPORTED_CURRENCIES = [
  "USD",
  "EUR",
  "GBP",
  "ARS",
  "BRL",
  "CLP",
  "MXN",
  "COP",
  "PEN",
  "UYU",
  "CAD",
  "AUD",
  "CHF",
  "JPY",
] as const;

export type SupportedCurrency = (typeof SUPPORTED_CURRENCIES)[number];

const SUPPORTED_CURRENCY_SET: ReadonlySet<string> = new Set(
  SUPPORTED_CURRENCIES,
);

export class Money {
  public readonly amount: number;
  public readonly currency: SupportedCurrency;

  constructor(amount: number, currency: string) {
    if (!Number.isFinite(amount) || amount < 0) {
      throw new InvalidMoneyAmountException(amount);
    }

    const normalizedCurrency = (currency ?? "").toUpperCase().trim();
    if (!SUPPORTED_CURRENCY_SET.has(normalizedCurrency)) {
      throw new InvalidCurrencyCodeException(currency);
    }

    this.amount = Math.round(amount * 100) / 100;
    this.currency = normalizedCurrency as SupportedCurrency;
  }

  public static create(amount: number, currency: string): Money {
    return new Money(amount, currency);
  }

  public equals(other: Money): boolean {
    return this.amount === other.amount && this.currency === other.currency;
  }
}
