export interface Rfc3161Response {
  readonly token: Buffer;
  readonly timestampUtc: Date;
  readonly authorityName: string;
}

export interface IRfc3161Provider {
  requestTimestamp(digestSha256Hex: string): Promise<Rfc3161Response>;
}
