package com.hercey.mail;

import io.rocketbase.mail.EmailTemplateBuilder;
import jakarta.mail.Message;
import jakarta.mail.MessagingException;
import jakarta.mail.Session;
import jakarta.mail.Transport;
import jakarta.mail.internet.InternetAddress;
import jakarta.mail.internet.MimeMessage;
import com.hercey.provider.MailServiceProvider;
import com.hercey.util.Env;

public abstract class Mailable implements Runnable{
    private final MailServiceProvider mailServiceProvider;
    private final EmailTemplateBuilder.EmailTemplateConfigBuilder emailTemplateConfigBuilder;

    public Mailable(){
        this.mailServiceProvider = MailServiceProvider.getInstance();
        this.emailTemplateConfigBuilder = EmailTemplateBuilder.builder();
    }

    @Override
    public void run() {
        try {
            Session mailSession = Session.getInstance(mailServiceProvider.getProperties(), mailServiceProvider.getAuthenticator());
            MimeMessage mimeMessage = new MimeMessage(mailSession);
            mimeMessage.setFrom(new InternetAddress(Env.get("app.mail")));
            build(mimeMessage);
            if (mimeMessage.getRecipients(Message.RecipientType.TO).length > 0){
                Transport.send(mimeMessage);
                System.out.println("[mail] Sent to " + mimeMessage.getRecipients(Message.RecipientType.TO)[0]);
            }else {
                System.err.println("[mail] Not sent: recipient list is empty");
            }
        } catch (MessagingException | RuntimeException e) {
            // Runs on a background thread: log instead of throwing, or the error would disappear silently.
            System.err.println("[mail] Sending failed: " + e);
            if (!mailServiceProvider.printsCodes()) {
                System.out.println(consolePreview()); // not printed yet, so the code is not lost
            }
        }
    }

    public abstract void build(Message message)throws MessagingException;

    /** Short text version printed to the console when email is not configured or sending fails. */
    public abstract String consolePreview();

    public EmailTemplateBuilder.EmailTemplateConfigBuilder getEmailTemplateBuilder() {
        return emailTemplateConfigBuilder;
    }


}
