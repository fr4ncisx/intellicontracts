import { describe, it, expect, beforeEach, jest } from 'bun:test';
import { NotificationsService } from '../../../../src/modules/notifications/notifications.service';
import type { EmailProvider } from '../../../../src/modules/notifications/email-provider.interface';

describe('NotificationsService', () => {
  let service: NotificationsService;
  let mockProvider: EmailProvider;

  beforeEach(() => {
    mockProvider = {
      send: jest.fn<EmailProvider['send']>().mockResolvedValue(true),
    };
    service = new NotificationsService(mockProvider);
  });

  it('must dispatch signature request with sign URL and PIN', async () => {
    const success = await service.sendSignatureRequest(
      'client@enterprise.com',
      'Fullstack Web App Agreement',
      'https://app.intellicontracts.com/sign/123',
      '849201'
    );

    expect(success).toBe(true);
    expect(mockProvider.send).toHaveBeenCalledWith(
      expect.objectContaining({
        to: 'client@enterprise.com',
        subject: expect.stringContaining('Signature Requested'),
        html: expect.stringContaining('849201'),
      })
    );
  });

  it('must dispatch execution notices to both parties upon contract completion', async () => {
    const success = await service.sendExecutionNotice(
      'freelancer@dev.com',
      'client@enterprise.com',
      'Fullstack Web App Agreement',
      'e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855',
      'https://app.intellicontracts.com/verify/e3b0c4'
    );

    expect(success).toBe(true);
    expect(mockProvider.send).toHaveBeenCalledTimes(2);
  });
});
