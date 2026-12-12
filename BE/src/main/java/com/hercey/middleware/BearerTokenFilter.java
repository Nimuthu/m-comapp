package com.hercey.middleware;

import com.hercey.service.AuthTokenService;
import com.hercey.util.TokenUtil;
import jakarta.servlet.Filter;
import jakarta.servlet.FilterChain;
import jakarta.servlet.ServletException;
import jakarta.servlet.ServletRequest;
import jakarta.servlet.ServletResponse;
import jakarta.servlet.http.HttpServletRequest;

import java.io.IOException;

/**
 * Runs before every /api/* request (registered in web.xml).
 *
 * If the request has "Authorization: Bearer <token>" and the token is valid, the request is wrapped so
 * request.getSession().getAttribute("user") returns the logged-in user. The rest of the backend was
 * written for browser sessions and reads the user that way, so it works unchanged with mobile tokens.
 *
 * This filter never blocks a request by itself: public endpoints stay public, and endpoints marked
 * @IsUser are rejected with 401 by AuthFilter when no valid user is attached.
 */
public class BearerTokenFilter implements Filter {

    /** Request attribute holding the SHA-256 of the current token (used by logout / password change). */
    public static final String TOKEN_HASH_ATTRIBUTE = "authTokenHash";

    private static final String BEARER_PREFIX = "Bearer ";

    private final AuthTokenService authTokenService = new AuthTokenService();

    @Override
    public void doFilter(ServletRequest servletRequest, ServletResponse servletResponse, FilterChain chain)
            throws IOException, ServletException {

        HttpServletRequest request = (HttpServletRequest) servletRequest;
        String header = request.getHeader("Authorization");

        if (header != null && header.regionMatches(true, 0, BEARER_PREFIX, 0, BEARER_PREFIX.length())) {
            String rawToken = header.substring(BEARER_PREFIX.length()).trim();
            AuthTokenService.AuthenticatedUser authenticated = authTokenService.authenticate(rawToken);

            if (authenticated != null) {
                TokenAuthenticatedRequest wrapped = new TokenAuthenticatedRequest(request);
                wrapped.getSession().setAttribute("user", authenticated.user());
                wrapped.getSession().setAttribute("isSeller", authenticated.isSeller());
                wrapped.setAttribute(TOKEN_HASH_ATTRIBUTE, TokenUtil.sha256(rawToken));
                chain.doFilter(wrapped, servletResponse);
                return;
            }
        }

        chain.doFilter(servletRequest, servletResponse);
    }
}
