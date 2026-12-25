import { Module } from "@nestjs/common";
import { NotificationsService } from "./notifications.service";
import { ResendProvider } from "./resend.provider";
import { SmtpProvider } from "./smtp.provider";
import { EmailProvider } from "./email-provider.interface";

@Module({
  providers: [
    ResendProvider,
    SmtpProvider,
    {
      provide: "EMAIL_PROVIDER",
      useFactory: (
        resend: ResendProvider,
        smtp: SmtpProvider,
      ): EmailProvider => {
        if (process.env.RESEND_API_KEY) {
          return resend;
        }
        return smtp;
      },
      inject: [ResendProvider, SmtpProvider],
    },
    NotificationsService,
  ],
  exports: [NotificationsService],
})
export class NotificationsModule {}
