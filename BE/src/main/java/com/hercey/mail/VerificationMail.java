package com.hercey.mail;

import com.hercey.util.Env;
import io.rocketbase.mail.model.HtmlTextEmail;
import jakarta.mail.Message;
import jakarta.mail.MessagingException;
import jakarta.mail.internet.InternetAddress;

/** Email with the 6-digit code the user enters in the app to verify their account. */
public class VerificationMail extends Mailable{
    private final String to;
    private final String verificationCode;

    public VerificationMail(String to, String verificationCode) {
        this.to = to;
        this.verificationCode = verificationCode;
    }

    @Override
    public void build(Message message) throws MessagingException {
        message.setRecipient(Message.RecipientType.TO, new InternetAddress(to));
        message.setSubject("Your verification code - " + Env.get("app.name"));

        HtmlTextEmail htmlTextEmail = getEmailTemplateBuilder()
                .header()
                .logo("https://cdn-icons-png.flaticon.com/512/7442/7442008.png").logoHeight(40).and()
                .text("Welcome to " + Env.get("app.name") + "!").h1().center().and()
                .text("Thanks for signing up. Enter this code in the app to verify your email address:").center().and()
                .text(verificationCode).h1().center().and()
                .text("If you did not create an account, you can ignore this email.").center().and()
                .copyright(Env.get("app.name")).suffix(". All Rights Reserved").and()
                .build();
        message.setContent(htmlTextEmail.getHtml(), "text/html; charset=utf-8");
    }

    @Override
    public String consolePreview() {
        return "[mail] Verification code for " + to + ": " + verificationCode;
    }
}
