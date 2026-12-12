package com.hercey.service;

import com.google.gson.JsonObject;
import com.hercey.dto.UserDTO;
import com.hercey.entity.Status;
import com.hercey.entity.User;
import com.hercey.mail.PasswordResetMail;
import com.hercey.mail.VerificationMail;
import com.hercey.middleware.BearerTokenFilter;
import com.hercey.provider.MailServiceProvider;
import com.hercey.util.AppUtil;
import com.hercey.util.HibernateUtil;
import com.hercey.util.PasswordUtil;
import com.hercey.validation.Validator;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpSession;
import org.hibernate.HibernateException;
import org.hibernate.Session;
import org.hibernate.Transaction;

import java.time.LocalDateTime;
import java.time.ZoneId;
import java.time.temporal.ChronoUnit;
import java.util.Locale;

/**
 * Account flows for the mobile app: register, verify email, login (with Remember me), logout,
 * forgot / reset password. Passwords and one-time codes are stored only as BCrypt hashes.
 *
 * Every method returns JSON in the project's usual shape: {"status": true|false, "message": "...", ...}
 */
public class UserService {

    private static final int RESET_CODE_VALID_MINUTES = 15;
    private static final int RESET_CODE_MAX_ATTEMPTS = 5;
    private static final int RESET_CODE_RESEND_SECONDS = 60;

    private static final String PASSWORD_RULES = "Password must be 8-20 characters with at least one uppercase letter, "
            + "one lowercase letter, one digit and one special character (@#$%^&-+=()), and no spaces.";

    /** Pre-computed hash so a login for an unknown email takes as long as a wrong password (no email probing by timing). */
    private static final String DUMMY_HASH = PasswordUtil.hash("timing-equaliser-not-a-real-password");

    private final AuthTokenService authTokenService = new AuthTokenService();

    // ------------------------------------------------------------------ register

    public String addNewUser(UserDTO userDTO) {
        JsonObject response = new JsonObject();
        boolean status = false;
        String message;

        String firstName = trim(userDTO.getFirstName());
        String lastName = trim(userDTO.getLastName());
        String email = normalizeEmail(userDTO.getEmail());
        String mobile = trim(userDTO.getMobile());
        String password = userDTO.getPassword();

        if (firstName.isEmpty()) {
            message = "First name is required";
        } else if (firstName.length() > 50) {
            message = "First name must be 50 characters or less";
        } else if (lastName.isEmpty()) {
            message = "Last name is required";
        } else if (lastName.length() > 50) {
            message = "Last name must be 50 characters or less";
        } else if (email.isEmpty()) {
            message = "Email is required";
        } else if (!email.matches(Validator.EMAIL_VALIDATION)) {
            message = "Please provide a valid email";
        } else if (mobile.isEmpty()) {
            message = "Mobile number is required";
        } else if (!mobile.matches(Validator.MOBILE_VALIDATION)) {
            message = "Please provide a valid mobile number (e.g. 0771234567)";
        } else if (password == null || password.isBlank()) {
            message = "Password is required";
        } else if (!password.matches(Validator.PASSWORD_VALIDATION)) {
            message = PASSWORD_RULES;
        } else if (!password.equals(userDTO.getConfirmPassword())) {
            message = "Passwords do not match";
        } else {
            try (Session hibernateSession = HibernateUtil.getSessionFactory().openSession()) {
                User existing = hibernateSession.createNamedQuery("User.getByEmail", User.class)
                        .setParameter("email", email)
                        .getSingleResultOrNull();

                if (existing != null) {
                    message = "Email is already registered";
                } else {
                    Status pendingStatus = findStatus(hibernateSession, Status.Type.PENDING);
                    String verificationCode = AppUtil.generateCode();

                    User user = new User();
                    user.setFirstName(firstName);
                    user.setLastName(lastName);
                    user.setMobile(mobile);
                    user.setEmail(email);
                    user.setPassword(PasswordUtil.hash(password));
                    user.setVerificationCode(PasswordUtil.hash(verificationCode));
                    user.setStatus(pendingStatus);

                    Transaction transaction = hibernateSession.beginTransaction();
                    try {
                        hibernateSession.persist(user);
                        transaction.commit();

                        MailServiceProvider.getInstance().sendMail(new VerificationMail(email, verificationCode));
                        status = true;
                        message = "Account created. We sent a 6-digit verification code to your email.";
                    } catch (HibernateException e) {
                        transaction.rollback();
                        message = "Account creation failed. Please try again!";
                    }
                }
            }
        }

        response.addProperty("status", status);
        response.addProperty("message", message);
        return AppUtil.GSON.toJson(response);
    }

    // ------------------------------------------------------------------ verify email

    public String verifyUserAccount(UserDTO userDTO) {
        JsonObject response = new JsonObject();
        boolean status = false;
        String message;

        String email = normalizeEmail(userDTO.getEmail());
        String code = trim(userDTO.getVerificationCode());

        if (email.isEmpty()) {
            message = "Email is required";
        } else if (!email.matches(Validator.EMAIL_VALIDATION)) {
            message = "Please provide a valid email";
        } else if (!code.matches(Validator.VERIFICATION_CODE_VALIDATION)) {
            message = "Verification code must be 6 digits";
        } else {
            try (Session hibernateSession = HibernateUtil.getSessionFactory().openSession()) {
                User user = findUserWithStatus(hibernateSession, email);

                if (user == null) {
                    message = "Invalid verification code";
                } else if (!Status.Type.PENDING.name().equals(user.getStatus().getValue())) {
                    message = "Account already verified. Please log in.";
                } else if (!PasswordUtil.verify(code, user.getVerificationCode())) {
                    message = "Invalid verification code";
                } else {
                    user.setStatus(findStatus(hibernateSession, Status.Type.VERIFIED));
                    user.setVerificationCode("");

                    Transaction transaction = hibernateSession.beginTransaction();
                    try {
                        hibernateSession.merge(user);
                        transaction.commit();
                        status = true;
                        message = "Email verified. You can now log in.";
                    } catch (HibernateException e) {
                        transaction.rollback();
                        message = "Verification failed. Please try again!";
                    }
                }
            }
        }

        response.addProperty("status", status);
        response.addProperty("message", message);
        return AppUtil.GSON.toJson(response);
    }

    public String resendVerificationCode(UserDTO userDTO) {
        JsonObject response = new JsonObject();
        String email = normalizeEmail(userDTO.getEmail());

        if (!email.matches(Validator.EMAIL_VALIDATION)) {
            response.addProperty("status", false);
            response.addProperty("message", "Please provide a valid email");
            return AppUtil.GSON.toJson(response);
        }

        try (Session hibernateSession = HibernateUtil.getSessionFactory().openSession()) {
            User user = findUserWithStatus(hibernateSession, email);

            if (user != null && Status.Type.PENDING.name().equals(user.getStatus().getValue())) {
                String verificationCode = AppUtil.generateCode();
                user.setVerificationCode(PasswordUtil.hash(verificationCode));

                Transaction transaction = hibernateSession.beginTransaction();
                hibernateSession.merge(user);
                transaction.commit();

                MailServiceProvider.getInstance().sendMail(new VerificationMail(email, verificationCode));
            }
        }

        // Same answer whether or not the account exists, so this cannot be used to discover emails.
        response.addProperty("status", true);
        response.addProperty("message", "If this email has an unverified account, a new code has been sent.");
        return AppUtil.GSON.toJson(response);
    }

    // ------------------------------------------------------------------ login / logout

    public String userLogin(UserDTO userDTO) {
        JsonObject response = new JsonObject();
        boolean status = false;
        String message;

        String email = normalizeEmail(userDTO.getEmail());
        String password = userDTO.getPassword();

        if (email.isEmpty()) {
            message = "Email is required";
        } else if (!email.matches(Validator.EMAIL_VALIDATION)) {
            message = "Please provide a valid email";
        } else if (password == null || password.isBlank()) {
            message = "Password is required";
        } else {
            try (Session hibernateSession = HibernateUtil.getSessionFactory().openSession()) {
                User user = findUserWithStatus(hibernateSession, email);

                boolean passwordOk = PasswordUtil.verify(password, user != null ? user.getPassword() : DUMMY_HASH);

                if (user == null || !passwordOk) {
                    message = "Invalid email or password";
                } else if (Status.Type.PENDING.name().equals(user.getStatus().getValue())) {
                    message = "Please verify your email before logging in.";
                    response.addProperty("needsVerification", true);
                } else if (!AuthTokenService.canLogin(user.getStatus())) {
                    message = "Your account has been suspended. Please contact support.";
                } else {
                    Transaction transaction = hibernateSession.beginTransaction();
                    try {
                        AuthTokenService.IssuedToken issued =
                                authTokenService.issue(hibernateSession, user, userDTO.isRememberMe());
                        transaction.commit();

                        response.addProperty("token", issued.token());
                        // UTC with a "Z" (e.g. 2027-01-11T10:15:30Z) so phones in any time zone read it correctly
                        response.addProperty("expiresAt", issued.expiresAt()
                                .atZone(ZoneId.systemDefault()).toInstant()
                                .truncatedTo(ChronoUnit.SECONDS).toString());
                        response.addProperty("rememberMe", issued.rememberMe());
                        response.add("user", toUserJson(user, isApprovedSeller(hibernateSession, user)));
                        status = true;
                        message = "Login successful";
                    } catch (HibernateException e) {
                        transaction.rollback();
                        message = "Login failed. Please try again!";
                    }
                }
            }
        }

        response.addProperty("status", status);
        response.addProperty("message", message);
        return AppUtil.GSON.toJson(response);
    }

    /** Deletes the token used for this request (the app should then forget it). */
    public String logout(HttpServletRequest request) {
        authTokenService.revoke((String) request.getAttribute(BearerTokenFilter.TOKEN_HASH_ATTRIBUTE));

        JsonObject response = new JsonObject();
        response.addProperty("status", true);
        response.addProperty("message", "Logged out");
        return AppUtil.GSON.toJson(response);
    }

    /** Who is logged in? The app calls this on start-up to check a remembered token is still valid. */
    public String currentUser(HttpServletRequest request) {
        HttpSession httpSession = request.getSession(false);
        User user = (User) httpSession.getAttribute("user");
        boolean isSeller = Boolean.TRUE.equals(httpSession.getAttribute("isSeller"));

        JsonObject response = new JsonObject();
        response.addProperty("status", true);
        response.add("user", toUserJson(user, isSeller));
        return AppUtil.GSON.toJson(response);
    }

    // ------------------------------------------------------------------ forgot / reset password

    /** Step 1: email a 6-digit reset code. */
    public String forgotPassword(UserDTO userDTO) {
        JsonObject response = new JsonObject();
        String email = normalizeEmail(userDTO.getEmail());

        if (!email.matches(Validator.EMAIL_VALIDATION)) {
            response.addProperty("status", false);
            response.addProperty("message", "Please provide a valid email");
            return AppUtil.GSON.toJson(response);
        }

        try (Session hibernateSession = HibernateUtil.getSessionFactory().openSession()) {
            User user = findUserWithStatus(hibernateSession, email);
            LocalDateTime now = LocalDateTime.now();

            boolean recentlySent = user != null && user.getResetCodeExpiresAt() != null
                    && user.getResetCodeExpiresAt().minusMinutes(RESET_CODE_VALID_MINUTES)
                    .plusSeconds(RESET_CODE_RESEND_SECONDS).isAfter(now);

            boolean allowed = user != null && (AuthTokenService.canLogin(user.getStatus())
                    || Status.Type.PENDING.name().equals(user.getStatus().getValue()));

            if (allowed && !recentlySent) {
                String resetCode = AppUtil.generateCode();
                user.setResetCodeHash(PasswordUtil.hash(resetCode));
                user.setResetCodeExpiresAt(now.plusMinutes(RESET_CODE_VALID_MINUTES));
                user.setResetAttempts(0);

                Transaction transaction = hibernateSession.beginTransaction();
                hibernateSession.merge(user);
                transaction.commit();

                MailServiceProvider.getInstance()
                        .sendMail(new PasswordResetMail(email, resetCode, RESET_CODE_VALID_MINUTES));
            }
        }

        // Same answer whether or not the account exists, so this cannot be used to discover emails.
        response.addProperty("status", true);
        response.addProperty("message", "If an account exists for this email, we sent a 6-digit reset code. "
                + "It expires in " + RESET_CODE_VALID_MINUTES + " minutes.");
        return AppUtil.GSON.toJson(response);
    }

    /** Step 2 (optional): check the code before showing the "new password" screen. Does not use it up. */
    public String verifyResetCode(UserDTO userDTO) {
        JsonObject response = new JsonObject();
        String email = normalizeEmail(userDTO.getEmail());
        String code = trim(userDTO.getVerificationCode());

        String error;
        try (Session hibernateSession = HibernateUtil.getSessionFactory().openSession()) {
            Transaction transaction = hibernateSession.beginTransaction();
            error = checkResetCode(hibernateSession, email, code);
            transaction.commit();
        }

        response.addProperty("status", error == null);
        response.addProperty("message", error == null ? "Code verified. Choose a new password." : error);
        return AppUtil.GSON.toJson(response);
    }

    /** Step 3: set the new password using the emailed code. Logs the user out on every device. */
    public String resetPassword(UserDTO userDTO) {
        JsonObject response = new JsonObject();
        boolean status = false;
        String message;

        String email = normalizeEmail(userDTO.getEmail());
        String code = trim(userDTO.getVerificationCode());
        String password = userDTO.getPassword();

        if (password == null || password.isBlank()) {
            message = "New password is required";
        } else if (!password.matches(Validator.PASSWORD_VALIDATION)) {
            message = PASSWORD_RULES;
        } else if (!password.equals(userDTO.getConfirmPassword())) {
            message = "Passwords do not match";
        } else {
            try (Session hibernateSession = HibernateUtil.getSessionFactory().openSession()) {
                Transaction transaction = hibernateSession.beginTransaction();
                try {
                    String error = checkResetCode(hibernateSession, email, code);
                    if (error != null) {
                        transaction.commit(); // keep the failed-attempt count
                        message = error;
                    } else {
                        User user = findUserWithStatus(hibernateSession, email);
                        user.setPassword(PasswordUtil.hash(password));
                        user.setResetCodeHash(null);
                        user.setResetCodeExpiresAt(null);
                        user.setResetAttempts(0);

                        // The code arrived by email, which proves the user owns the address.
                        if (Status.Type.PENDING.name().equals(user.getStatus().getValue())) {
                            user.setStatus(findStatus(hibernateSession, Status.Type.VERIFIED));
                            user.setVerificationCode("");
                        }
                        hibernateSession.merge(user);
                        authTokenService.revokeAllForUser(hibernateSession, user, null);
                        transaction.commit();

                        status = true;
                        message = "Password reset successful. Please log in with your new password.";
                    }
                } catch (HibernateException e) {
                    transaction.rollback();
                    message = "Password reset failed. Please try again!";
                }
            }
        }

        response.addProperty("status", status);
        response.addProperty("message", message);
        return AppUtil.GSON.toJson(response);
    }

    /**
     * Returns null if the reset code is valid, otherwise an error message.
     * Counts wrong guesses; after RESET_CODE_MAX_ATTEMPTS the code stops working.
     * Must run inside a transaction.
     */
    private String checkResetCode(Session hibernateSession, String email, String code) {
        if (!email.matches(Validator.EMAIL_VALIDATION)) {
            return "Please provide a valid email";
        }
        if (!code.matches(Validator.VERIFICATION_CODE_VALIDATION)) {
            return "Reset code must be 6 digits";
        }

        User user = findUserWithStatus(hibernateSession, email);
        if (user == null || user.getResetCodeHash() == null || user.getResetCodeExpiresAt() == null) {
            return "Invalid or expired code. Please request a new one.";
        }
        if (user.getResetCodeExpiresAt().isBefore(LocalDateTime.now())) {
            return "This code has expired. Please request a new one.";
        }
        if (user.getResetAttempts() >= RESET_CODE_MAX_ATTEMPTS) {
            return "Too many wrong attempts. Please request a new code.";
        }
        if (!PasswordUtil.verify(code, user.getResetCodeHash())) {
            user.setResetAttempts(user.getResetAttempts() + 1);
            hibernateSession.merge(user);
            int left = RESET_CODE_MAX_ATTEMPTS - user.getResetAttempts();
            return left > 0
                    ? "Incorrect code. " + left + " attempt" + (left == 1 ? "" : "s") + " left."
                    : "Too many wrong attempts. Please request a new code.";
        }
        return null;
    }

    // ------------------------------------------------------------------ helpers

    private static String trim(String value) {
        return value == null ? "" : value.trim();
    }

    private static String normalizeEmail(String email) {
        return trim(email).toLowerCase(Locale.ROOT);
    }

    private static User findUserWithStatus(Session hibernateSession, String email) {
        return hibernateSession.createNamedQuery("User.getByEmailWithStatus", User.class)
                .setParameter("email", email)
                .getSingleResultOrNull();
    }

    private static Status findStatus(Session hibernateSession, Status.Type type) {
        Status status = hibernateSession.createNamedQuery("Status.findByValue", Status.class)
                .setParameter("value", type.name())
                .getSingleResultOrNull();
        if (status == null) {
            throw new IllegalStateException("Status '" + type.name() + "' missing. Run DB/seed.sql.");
        }
        return status;
    }

    private static boolean isApprovedSeller(Session hibernateSession, User user) {
        Long count = hibernateSession.createQuery(
                        "SELECT COUNT(s) FROM Seller s WHERE s.user = :user AND s.status.value = :approved", Long.class)
                .setParameter("user", user)
                .setParameter("approved", Status.Type.APPROVED.name())
                .getSingleResult();
        return count > 0;
    }

    // The user as the app sees it (also used by ProfileService after a profile update).
    static JsonObject toUserJson(User user, boolean isSeller) {
        JsonObject json = new JsonObject();
        json.addProperty("id", user.getId());
        json.addProperty("firstName", user.getFirstName());
        json.addProperty("lastName", user.getLastName());
        json.addProperty("email", user.getEmail());
        json.addProperty("mobile", user.getMobile());
        json.addProperty("isSeller", isSeller);
        return json;
    }
}
