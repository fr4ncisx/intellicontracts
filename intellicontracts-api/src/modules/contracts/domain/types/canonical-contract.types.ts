export type CanonicalContractPayload = Readonly<Record<string, unknown>>;

export interface JsonWebKeySecp256r1 {
  readonly kty: "EC";
  readonly crv: "P-256";
  readonly x: string;
  readonly y: string;
  readonly ext?: boolean;
  readonly key_ops?: readonly string[];
}
