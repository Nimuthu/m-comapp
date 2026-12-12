package com.hercey.util;

import java.io.IOException;
import java.io.InputStream;
import java.util.Properties;

/**
 * Reads settings from src/main/resources/app.properties.
 * That file holds secrets and is git-ignored: copy app.properties.example to create it.
 */
public class Env {

    private static final Properties APP_PROPERTIES = new Properties();

    static {

        try (InputStream inputStream = Env.class.getClassLoader().getResourceAsStream("app.properties")) {

            if (inputStream == null) {
                throw new IllegalStateException(
                        "app.properties not found. Copy src/main/resources/app.properties.example "
                                + "to src/main/resources/app.properties and fill in your values.");
            }
            APP_PROPERTIES.load(inputStream);

        } catch (IOException e) {
            throw new RuntimeException("Application properties loading failed: " + e.getMessage());
        }

    }

    public static String get(String key) {
        String value = APP_PROPERTIES.getProperty(key);
        return value == null ? null : value.trim();
    }

    public static String get(String key, String defaultValue) {
        String value = get(key);
        return (value == null || value.isEmpty()) ? defaultValue : value;
    }

    /** Like get(), but fails fast with a clear message when the key is missing or empty. */
    public static String require(String key) {
        String value = get(key);
        if (value == null || value.isEmpty()) {
            throw new IllegalStateException("Missing required setting '" + key + "' in app.properties");
        }
        return value;
    }

    public static Properties getAppProperties() {
        return APP_PROPERTIES;
    }

}
