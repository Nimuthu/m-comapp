package com.hercey.middleware;

import com.hercey.Annotation.IsUser;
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
 * Protects every endpoint (or controller) marked @IsUser.
 * The user is attached by BearerTokenFilter (mobile token); without one the request gets 401.
 */
@Provider
@Priority(Priorities.AUTHENTICATION)
@IsUser
public class AuthFilter implements ContainerRequestFilter {

    @Context
    private HttpServletRequest request;

    @Override
    public void filter(ContainerRequestContext containerRequestContext) {
        HttpSession httpSession = request.getSession(false);

        if (httpSession == null || httpSession.getAttribute("user") == null) {
            containerRequestContext.abortWith(Response.status(Response.Status.UNAUTHORIZED)
                    .header("X-Auth-Required", "true")
                    .header("X-Auth-Message", "Session expired or not logged in")
                    .entity("{\"status\":false,\"message\":\"Authentication required. Please log in again.\"}")
                    .type("application/json")
                    .build());
        }
    }
}
