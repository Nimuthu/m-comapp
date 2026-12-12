package com.hercey;

import com.hercey.config.AppConfig;
import com.hercey.listener.ContextPathListener;
import com.hercey.util.Env;
import com.hercey.util.HibernateUtil;
import org.apache.catalina.Context;
import org.apache.catalina.LifecycleException;
import org.apache.catalina.startup.Tomcat;
import org.glassfish.jersey.servlet.ServletContainer;

import java.io.File;

/**
 * Starts the backend: embedded Tomcat + Jersey REST API.
 *
 *   REST API:      http://localhost:8080/hercey/api/...
 *   Static images: http://localhost:8080/hercey/assets/images/...  (product photos, category icons)
 *
 * Run from the BE folder:  mvn compile exec:java
 */
public class Main {

    private static final String CONTEXT_PATH = "/hercey";

    public static void main(String[] args) {
        // Builds the Hibernate SessionFactory now, so a wrong DB password or a missing table
        // stops the server immediately with a clear error instead of failing on the first request.
        HibernateUtil.getSessionFactory();

        int port = Integer.parseInt(Env.get("server.port", "8080"));

        try {
            Tomcat tomcat = new Tomcat();
            tomcat.setPort(port);
            tomcat.getConnector();

            // src/main/webapp now only holds WEB-INF/web.xml and assets/images (no web pages).
            Context context = tomcat.addWebapp(CONTEXT_PATH, new File("src/main/webapp").getAbsolutePath());
            // Load web.xml classes (Tomcat, filters) from the same class loader as this app.
            // Needed when started with "mvn exec:java", which runs the app in its own class loader.
            context.setParentClassLoader(Main.class.getClassLoader());
            Tomcat.addServlet(context, "JerseyServlet", new ServletContainer(new AppConfig()));
            context.addServletMappingDecoded("/api/*", "JerseyServlet");

            context.addApplicationListener(ContextPathListener.class.getName());

            Runtime.getRuntime().addShutdownHook(new Thread(HibernateUtil::shutDown));

            tomcat.start();
            System.out.println("API running at: http://localhost:" + port + CONTEXT_PATH + "/api");
            tomcat.getServer().await();

        } catch (LifecycleException e) {
            throw new RuntimeException("Tomcat Embedded Server loading failed: " + e.getMessage());
        }
    }
}
