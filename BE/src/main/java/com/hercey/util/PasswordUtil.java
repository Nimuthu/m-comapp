package com.hercey.util;

import at.favre.lib.crypto.bcrypt.BCrypt;

/**
 * BCrypt hashing for passwords and one-time codes.
 *
 * A BCrypt hash includes its own random salt and cost factor, e.g.
 *   $2a$12$R9h/cIPz0gi.URNNX3kh2OPST9/PgBkqquzi.Ss7KIUgO2t0jWMUW
 * so the same password gives a different hash every time, and the plain
 * password can never be recovered from the database.
 */
public final class PasswordUtil {

    /** Work factor: each +1 doubles the time to compute a hash (12 is about 250 ms). */
    private static final int COST = 12;

    private PasswordUtil() {
    }

    public static String hash(String plainText) {
        return BCrypt.withDefaults().hashToString(COST, plainText.toCharArray());
    }

    /** Returns true only if plainText matches the stored BCrypt hash. Never throws. */
    public static boolean verify(String plainText, String storedHash) {
        if (plainText == null || storedHash == null || !storedHash.startsWith("$2")) {
            return false;
        }
        try {
            return BCrypt.verifyer().verify(plainText.toCharArray(), storedHash).verified;
        } catch (IllegalArgumentException e) {
            return false;
        }
    }
}
