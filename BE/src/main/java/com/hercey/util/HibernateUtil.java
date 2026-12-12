package com.hercey.util;

import org.hibernate.HibernateException;
import org.hibernate.SessionFactory;
import org.hibernate.cfg.Configuration;

public class HibernateUtil {

    private static final SessionFactory sessionFactory;

    static {

        try {

            // Mappings and dialect come from hibernate.cfg.xml;
            // connection details come from app.properties so no secrets live in source control.
            sessionFactory = new Configuration()
                    .configure()
                    .setProperty("hibernate.connection.url", Env.require("db.url"))
                    .setProperty("hibernate.connection.username", Env.require("db.username"))
                    .setProperty("hibernate.connection.password", Env.require("db.password"))
                    .buildSessionFactory();

        } catch (HibernateException e) {
            e.printStackTrace();
            throw new ExceptionInInitializerError("SessionFactory creation failed: " + e.getMessage());
        }

    }

    public static SessionFactory getSessionFactory() {
        return sessionFactory;
    }

    public static void shutDown() {
        if (sessionFactory != null) {
            sessionFactory.close();
        }
    }


}
