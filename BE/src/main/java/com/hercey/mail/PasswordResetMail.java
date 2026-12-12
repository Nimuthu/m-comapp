package com.hercey.mail;

import com.hercey.util.Env;
import io.rocketbase.mail.model.HtmlTextEmail;
import jakarta.mail.Message;
import jakarta.mail.MessagingException;
import jakarta.mail.internet.InternetAddress;

/** Email with the 6-digit code used to reset a forgotten password. */
public class PasswordResetMail extends Mailable {
    private final String to;
    private final String resetCode;
    private final int validMinutes;

    public PasswordResetMail(String to, String resetCode, int validMinutes) {
        this.to = to;
        this.resetCode = resetCode;
        this.validMinutes = validMinutes;
    }

    @Override
    public void build(Message message) throws MessagingException {
        message.setRecipient(Message.RecipientType.TO, new InternetAddress(to));
        message.setSubject("Reset your password - " + Env.get("app.name"));

        HtmlTextEmail htmlTextEmail = getEmailTemplateBuilder()
                .header()
                .logo("https://cdn-icons-png.flaticon.com/512/7442/7442008.png").logoHeight(40).and()
                .text("Password reset").h1().center().and()
                .text("We received a request to reset your " + Env.get("app.name") + " password. "
                        + "Enter this code in the app:").center().and()
                .text(resetCode).h1().center().and()
                .text("The code expires in " + validMinutes + " minutes.").center().and()
                .text("If you did not ask to reset your password, you can ignore this email. "
                        + "Your password will not change.").center().and()
                .copyright(Env.get("app.name")).suffix(". All Rights Reserved").and()
                .build();
        message.setContent(htmlTextEmail.getHtml(), "text/html; charset=utf-8");
    }

    @Override
    public String consolePreview() {
        return "[mail] Password reset code for " + to + ": " + resetCode + " (valid " + validMinutes + " min)";
    }
}
