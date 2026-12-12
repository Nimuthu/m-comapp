package com.hercey.provider;

import com.hercey.mail.Mailable;
import com.hercey.util.Env;
import jakarta.mail.Authenticator;
import jakarta.mail.PasswordAuthentication;
import java.util.Properties;
import java.util.concurrent.BlockingQueue;
import java.util.concurrent.LinkedBlockingQueue;
import java.util.concurrent.ThreadPoolExecutor;
import java.util.concurrent.TimeUnit;

/**
 * Sends emails on background threads through SMTP (Gmail).
 * If mail.username / mail.password are not set in app.properties, emails are printed to the
 * console instead, so codes can still be used during development.
 */
public class MailServiceProvider {
    private ThreadPoolExecutor executor;
    private Authenticator authenticator;
    private final BlockingQueue<Runnable> blockingQueue = new LinkedBlockingQueue<>();
    private final Properties properties = new Properties();
    private static MailServiceProvider mailServiceProvider;

    private MailServiceProvider(){
        properties.put("mail.smtp.auth",true);
        properties.put("mail.smtp.starttls.enable",true);
        properties.put("mail.smtp.host", Env.get("mail.host", "smtp.gmail.com"));
        properties.put("mail.smtp.port", Env.get("mail.port", "587"));
    }

    public static synchronized MailServiceProvider getInstance() {
        if (mailServiceProvider == null) {
            mailServiceProvider = new MailServiceProvider();
        }
        return mailServiceProvider;
    }

    public synchronized void start(){
        if (executor != null) {
            return; // already started
        }
        authenticator = new Authenticator() {
            @Override
            protected PasswordAuthentication getPasswordAuthentication() {
                return new PasswordAuthentication(Env.get("mail.username"),Env.get("mail.password"));
            }
        };

        executor = new ThreadPoolExecutor(2,5,5,
                TimeUnit.SECONDS,blockingQueue,new ThreadPoolExecutor.AbortPolicy());
        executor.prestartCoreThread();
        if (isConfigured()) {
            System.out.println("\u001B[32mEmailServiceProvider Initialized.....\u001B[0m");
        } else {
            System.out.println("\u001B[33mEmail not configured (mail.username/mail.password empty): "
                    + "codes will be printed in this console.\u001B[0m");
        }
    }

    /** mail.print.codes=true (the default) prints every code to the console, even when the email is sent. For development. */
    public boolean printsCodes() {
        return Boolean.parseBoolean(Env.get("mail.print.codes", "true"));
    }

    public boolean isConfigured() {
        String username = Env.get("mail.username");
        String password = Env.get("mail.password");
        return username != null && !username.isEmpty() && password != null && !password.isEmpty();
    }

    public Properties getProperties() {
        return properties;
    }

    public Authenticator getAuthenticator() {
        return authenticator;
    }

    public void shutdown(){
        if (executor != null){
            executor.shutdown();
        }
    }

    public void sendMail(Mailable mailable){
        if (printsCodes() || !isConfigured() || executor == null) {
            System.out.println("\u001B[36m" + mailable.consolePreview() + "\u001B[0m");
        }
        if (!isConfigured() || executor == null) {
            return;
        }
        executor.execute(mailable);
    }
}
