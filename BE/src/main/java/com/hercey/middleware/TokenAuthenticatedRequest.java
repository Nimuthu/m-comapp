package com.hercey.middleware;

import jakarta.servlet.ServletContext;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletRequestWrapper;
import jakarta.servlet.http.HttpSession;

import java.util.Collections;
import java.util.Enumeration;
import java.util.Map;
import java.util.UUID;
import java.util.concurrent.ConcurrentHashMap;

/**
 * A request authenticated by a Bearer token.
 *
 * getSession() returns a session that exists only for this one request (nothing is kept on the server and
 * no JSESSIONID cookie is sent). BearerTokenFilter puts the logged-in user into it, so existing code that
 * calls request.getSession().getAttribute("user") keeps working for the mobile app.
 */
public class TokenAuthenticatedRequest extends HttpServletRequestWrapper {

    private final RequestScopedSession session;

    public TokenAuthenticatedRequest(HttpServletRequest request) {
        super(request);
        this.session = new RequestScopedSession(request.getServletContext());
    }

    @Override
    public HttpSession getSession() {
        return session;
    }

    @Override
    public HttpSession getSession(boolean create) {
        return session;
    }

    /** In-memory HttpSession that lives for a single request. */
    private static final class RequestScopedSession implements HttpSession {

        private final Map<String, Object> attributes = new ConcurrentHashMap<>();
        private final ServletContext servletContext;
        private final String id = UUID.randomUUID().toString();
        private final long creationTime = System.currentTimeMillis();

        private RequestScopedSession(ServletContext servletContext) {
            this.servletContext = servletContext;
        }

        @Override
        public long getCreationTime() {
            return creationTime;
        }

        @Override
        public String getId() {
            return id;
        }

        @Override
        public long getLastAccessedTime() {
            return creationTime;
        }

        @Override
        public ServletContext getServletContext() {
            return servletContext;
        }

        @Override
        public void setMaxInactiveInterval(int interval) {
            // Not applicable: the session ends with the request.
        }

        @Override
        public int getMaxInactiveInterval() {
            return 0;
        }

        @Override
        public Object getAttribute(String name) {
            return attributes.get(name);
        }

        @Override
        public Enumeration<String> getAttributeNames() {
            return Collections.enumeration(attributes.keySet());
        }

        @Override
        public void setAttribute(String name, Object value) {
            // ConcurrentHashMap rejects nulls; setting null means "remove", as in the Servlet spec.
            if (value == null) {
                attributes.remove(name);
            } else {
                attributes.put(name, value);
            }
        }

        @Override
        public void removeAttribute(String name) {
            attributes.remove(name);
        }

        @Override
        public void invalidate() {
            attributes.clear();
        }

        @Override
        public boolean isNew() {
            return true;
        }
    }
}
