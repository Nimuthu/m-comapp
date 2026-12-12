package com.hercey.service;

import com.hercey.entity.AuthToken;
import com.hercey.entity.Seller;
import com.hercey.entity.Status;
import com.hercey.entity.User;
import com.hercey.util.Env;
import com.hercey.util.HibernateUtil;
import com.hercey.util.TokenUtil;
import org.hibernate.Session;
import org.hibernate.Transaction;

import java.time.LocalDateTime;

/**
 * Login tokens for the mobile app ("Remember me").
 *
 * - Login creates a random token. The app gets the raw token; the database keeps only its SHA-256 hash.
 * - Remember me ON:  the token lasts auth.token.remember.days (default 30 days) and the app saves it.
 * - Remember me OFF: the token lasts auth.token.session.hours (default 12 hours) and the app keeps it
 *   in memory only, so closing the app logs the user out.
 * - Logout deletes the token; password change/reset deletes the user's other tokens.
 */
public class AuthTokenService {

    private static final int REMEMBER_DAYS = Integer.parseInt(Env.get("auth.token.remember.days", "30"));
    private static final int SESSION_HOURS = Integer.parseInt(Env.get("auth.token.session.hours", "12"));

    public record IssuedToken(String token, LocalDateTime expiresAt, boolean rememberMe) {
    }

    public record AuthenticatedUser(User user, boolean isSeller) {
    }

    /** Statuses that are allowed to use the app (PENDING = email not verified yet, BLOCKED etc. = suspended). */
    public static boolean canLogin(Status status) {
        String value = status.getValue();
        return Status.Type.VERIFIED.name().equals(value) || Status.Type.ACTIVE.name().equals(value);
    }

    /** Creates and stores a new token for this user. Uses the caller's transaction. */
    public IssuedToken issue(Session hibernateSession, User user, boolean rememberMe) {
        LocalDateTime now = LocalDateTime.now();
        LocalDateTime expiresAt = rememberMe ? now.plusDays(REMEMBER_DAYS) : now.plusHours(SESSION_HOURS);

        String rawToken = TokenUtil.newToken();

        AuthToken authToken = new AuthToken();
        authToken.setUser(user);
        authToken.setTokenHash(TokenUtil.sha256(rawToken));
        authToken.setRememberMe(rememberMe);
        authToken.setExpiresAt(expiresAt);
        hibernateSession.persist(authToken);

        // Housekeeping: drop this user's expired tokens.
        hibernateSession.createMutationQuery("DELETE FROM AuthToken t WHERE t.user = :user AND t.expiresAt <= :now")
                .setParameter("user", user)
                .setParameter("now", now)
                .executeUpdate();

        return new IssuedToken(rawToken, expiresAt, rememberMe);
    }

    /**
     * Looks up the user behind a raw token from the Authorization header.
     * Returns null if the token is unknown, expired, or the account is no longer allowed to log in.
     */
    public AuthenticatedUser authenticate(String rawToken) {
        if (rawToken == null || rawToken.isBlank()) {
            return null;
        }
        try (Session hibernateSession = HibernateUtil.getSessionFactory().openSession()) {
            AuthToken authToken = hibernateSession.createNamedQuery("AuthToken.findActiveByHash", AuthToken.class)
                    .setParameter("hash", TokenUtil.sha256(rawToken))
                    .setParameter("now", LocalDateTime.now())
                    .uniqueResult();

            if (authToken == null || !canLogin(authToken.getUser().getStatus())) {
                return null;
            }

            User user = authToken.getUser();
            Seller seller = hibernateSession.createQuery(
                            "FROM Seller s JOIN FETCH s.status WHERE s.user = :user", Seller.class)
                    .setParameter("user", user)
                    .uniqueResult();
            boolean isSeller = seller != null && Status.Type.APPROVED.name().equals(seller.getStatus().getValue());

            return new AuthenticatedUser(user, isSeller);
        }
    }

    /** Logout: deletes one token by its hash. */
    public void revoke(String tokenHash) {
        if (tokenHash == null) {
            return;
        }
        try (Session hibernateSession = HibernateUtil.getSessionFactory().openSession()) {
            Transaction transaction = hibernateSession.beginTransaction();
            hibernateSession.createMutationQuery("DELETE FROM AuthToken t WHERE t.tokenHash = :hash")
                    .setParameter("hash", tokenHash)
                    .executeUpdate();
            transaction.commit();
        }
    }

    /**
     * Logs the user out everywhere, except the token given in keepTokenHash (may be null).
     * Uses the caller's transaction.
     */
    public void revokeAllForUser(Session hibernateSession, User user, String keepTokenHash) {
        if (keepTokenHash == null) {
            hibernateSession.createMutationQuery("DELETE FROM AuthToken t WHERE t.user = :user")
                    .setParameter("user", user)
                    .executeUpdate();
        } else {
            hibernateSession.createMutationQuery("DELETE FROM AuthToken t WHERE t.user = :user AND t.tokenHash <> :keep")
                    .setParameter("user", user)
                    .setParameter("keep", keepTokenHash)
                    .executeUpdate();
        }
    }
}
