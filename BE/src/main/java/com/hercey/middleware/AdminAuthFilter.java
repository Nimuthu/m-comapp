package com.hercey.middleware;

import com.hercey.Annotation.IsAdmin;
import jakarta.annotation.Priority;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpSession;
import jakarta.ws.rs.Priorities;
import jakarta.ws.rs.container.ContainerRequestContext;
import jakarta.ws.rs.container.ContainerRequestFilter;
import jakarta.ws.rs.core.Context;
import jakarta.ws.rs.core.Response;
import jakarta.ws.rs.ext.Provider;

/**
 * Protects every endpoint (or controller) marked @IsAdmin.
 * Admins log in with POST /admin/login, which stores "admin" in the server session (cookie based,
 * e.g. from Postman or a browser). Without it the request gets 403.
 */
@Provider
@Priority(Priorities.AUTHORIZATION)
@IsAdmin
public class AdminAuthFilter implements ContainerRequestFilter {

    @Context
    private HttpServletRequest request;

    @Override
    public void filter(ContainerRequestContext containerRequestContext) {
        HttpSession httpSession = request.getSession(false);

        if (httpSession == null || httpSession.getAttribute("admin") == null) {
            containerRequestContext.abortWith(Response.status(Response.Status.FORBIDDEN)
                    .entity("{\"status\":false,\"message\":\"Admin access required.\"}")
                    .type("application/json")
                    .build());
        }
    }
}
