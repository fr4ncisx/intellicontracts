import { describe, it, expect, beforeEach } from 'bun:test';
import {
  ContractEventStreamService,
  ContractStreamEvent,
} from '../../../../src/modules/realtime-events/contract-event-stream.service';
import { WebhooksService } from '../../../../src/modules/realtime-events/webhooks.service';
import { firstValueFrom } from 'rxjs';

describe('Real-Time Events & Webhooks Engine', () => {
  let streamService: ContractEventStreamService;
  let webhooksService: WebhooksService;

  beforeEach(() => {
    streamService = new ContractEventStreamService();
    webhooksService = new WebhooksService();
  });

  describe('ContractEventStreamService (SSE)', () => {
    it('must emit and filter events strictly matching contract ID', async () => {
      const targetContractId = 'contract-target-123';
      const otherContractId = 'contract-other-456';

      const eventPromise = firstValueFrom(
        streamService.getContractEventObservable(targetContractId)
      );

      // Emit event for unrelated contract
      streamService.emitContractEvent({
        contractId: otherContractId,
        eventType: 'SIGNATURE_SUBMITTED',
        timestampUtc: new Date().toISOString(),
        payload: { signerRole: 'RECIPIENT_CLIENT' },
      });

      // Emit event for target contract
      const targetEvent: ContractStreamEvent = {
        contractId: targetContractId,
        eventType: 'CONTRACT_FULLY_SIGNED',
        timestampUtc: new Date().toISOString(),
        payload: { status: 'FULLY_SIGNED' },
      };
      streamService.emitContractEvent(targetEvent);

      const received = await eventPromise;
      expect(received).toBeDefined();
      expect(received.type).toBe('CONTRACT_FULLY_SIGNED');
      expect(JSON.parse(received.data)).toEqual(targetEvent);
    });
  });

  describe('WebhooksService (HMAC-SHA256 & Replay Protection)', () => {
    const secret = 'whsec_TestSecretKeyWithHighEntropy9988!';
    const payload = JSON.stringify({
      contractId: 'contract-test-789',
      eventType: 'MILESTONE_ACCEPTED',
      amountCents: 150000,
    });

    it('must generate deterministic HMAC-SHA256 signature and verify successfully', () => {
      const now = Math.floor(Date.now() / 1000);
      const signatureHeader = webhooksService.signPayload(payload, secret, now);

      expect(signatureHeader).toContain(`t=${now}`);
      expect(signatureHeader).toContain('v1=');

      const isValid = webhooksService.verifySignature(payload, signatureHeader, secret, 300);
      expect(isValid).toBe(true);
    });

    it('must reject signature if payload was tampered', () => {
      const now = Math.floor(Date.now() / 1000);
      const signatureHeader = webhooksService.signPayload(payload, secret, now);

      const tamperedPayload = payload.replace('150000', '999999');
      const isValid = webhooksService.verifySignature(tamperedPayload, signatureHeader, secret, 300);
      expect(isValid).toBe(false);
    });

    it('must reject signature if secret is incorrect', () => {
      const now = Math.floor(Date.now() / 1000);
      const signatureHeader = webhooksService.signPayload(payload, secret, now);

      const isValid = webhooksService.verifySignature(payload, signatureHeader, 'wrong_secret', 300);
      expect(isValid).toBe(false);
    });

    it('must reject stale timestamps beyond tolerance threshold (replay attack mitigation)', () => {
      const oldTimestamp = Math.floor(Date.now() / 1000) - 600; // 10 minutes ago
      const signatureHeader = webhooksService.signPayload(payload, secret, oldTimestamp);

      // Tolerance is 300 seconds (5 min)
      const isValid = webhooksService.verifySignature(payload, signatureHeader, secret, 300);
      expect(isValid).toBe(false);
    });

    it('must block private, loopback, and cloud metadata URLs (OWASP A10 anti-SSRF)', async () => {
      expect(webhooksService.isSafeWebhookUrl('http://127.0.0.1:8080/hook')).toBe(false);
      expect(webhooksService.isSafeWebhookUrl('http://localhost:3000/hook')).toBe(false);
      expect(webhooksService.isSafeWebhookUrl('http://169.254.169.254/latest/meta-data/')).toBe(false);
      expect(webhooksService.isSafeWebhookUrl('http://10.0.0.1/webhook')).toBe(false);
      expect(webhooksService.isSafeWebhookUrl('http://192.168.1.50/webhook')).toBe(false);
      expect(webhooksService.isSafeWebhookUrl('ftp://example.com/webhook')).toBe(false);

      // Public https URLs are permitted
      expect(webhooksService.isSafeWebhookUrl('https://api.external-partner.com/webhooks')).toBe(true);

      const event: ContractStreamEvent = {
        contractId: 'test-contract',
        eventType: 'MILESTONE_ACCEPTED',
        timestampUtc: new Date().toISOString(),
        payload: { milestoneId: 'm1' },
      };


      const result = await webhooksService.dispatchWebhook('http://169.254.169.254/creds', event, secret);
      expect(result.success).toBe(false);
      expect(result.error).toContain('SSRF protection');
    });
  });
});

