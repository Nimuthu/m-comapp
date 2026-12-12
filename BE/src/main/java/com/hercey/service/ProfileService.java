package com.hercey.service;

import com.google.gson.JsonArray;
import com.google.gson.JsonObject;
import com.hercey.dto.AddressRequestDTO;
import com.hercey.dto.UserDTO;
import com.hercey.entity.Address;
import com.hercey.entity.City;
import com.hercey.entity.User;
import com.hercey.middleware.BearerTokenFilter;
import com.hercey.util.AppUtil;
import com.hercey.util.HibernateUtil;
import com.hercey.util.PasswordUtil;
import com.hercey.validation.Validator;
import jakarta.servlet.http.HttpServletRequest;
import org.hibernate.Session;
import org.hibernate.Transaction;

import java.util.List;

/**
 * The signed-in user's profile and address book, for the Account screens of the mobile app:
 * update name and mobile, change password, and list / add / edit / delete addresses and choose
 * the primary (default delivery) address.
 */
public class ProfileService {
    public static final int ADDRESS_LINE_MAX = 45; // size of address.line_one / line_two
    private static final int NAME_MAX = 50;
    private static final int MAX_ADDRESSES = 10;

    // ---- Profile ----

    /** Updates first name, last name and mobile. Answers with the updated user. */
    public String updateProfile(UserDTO details, HttpServletRequest request) {
        if (details == null) {
            return reply(false, "Missing profile details.");
        }
        String firstName = trimmed(details.getFirstName());
        String lastName = trimmed(details.getLastName());
        String mobile = trimmed(details.getMobile());

        String problem = null;
        if (firstName.isEmpty()) {
            problem = "First name is required.";
        } else if (firstName.length() > NAME_MAX) {
            problem = "First name must be " + NAME_MAX + " characters or fewer.";
        } else if (lastName.isEmpty()) {
            problem = "Last name is required.";
        } else if (lastName.length() > NAME_MAX) {
            problem = "Last name must be " + NAME_MAX + " characters or fewer.";
        } else if (!mobile.matches(Validator.MOBILE_VALIDATION)) {
            problem = "Enter a valid mobile number, e.g. 0771234567.";
        }
        if (problem != null) {
            return reply(false, problem);
        }

        int userId = currentUser(request).getId();
        try (Session session = HibernateUtil.getSessionFactory().openSession()) {
            Transaction tx = session.beginTransaction();
            try {
                User user = session.find(User.class, userId);
                user.setFirstName(firstName);
                user.setLastName(lastName);
                user.setMobile(mobile);
                tx.commit();

                JsonObject response = new JsonObject();
                response.addProperty("status", true);
                response.addProperty("message", "Profile updated.");
                response.add("user", UserService.toUserJson(user, isSeller(request)));
                return AppUtil.GSON.toJson(response);
            } catch (RuntimeException e) {
                if (tx.isActive()) {
                    tx.rollback();
                }
                throw e;
            }
        } catch (RuntimeException e) {
            e.printStackTrace();
            return reply(false, "Couldn't update your profile. Please try again.");
        }
    }

    /**
     * Changes the password after checking the current one. Every other device signed in to this
     * account is signed out; the device making the change stays signed in.
     * Body: {"password": current, "newPassword": new, "confirmPassword": new}
     */
    public String updatePassword(UserDTO details, HttpServletRequest request) {
        if (details == null) {
            return reply(false, "Missing password details.");
        }
        String currentPassword = details.getPassword();
        String newPassword = details.getNewPassword();

        String problem = null;
        if (currentPassword == null || currentPassword.isBlank()) {
            problem = "Enter your current password.";
        } else if (newPassword == null || newPassword.isBlank()) {
            problem = "Enter a new password.";
        } else if (!newPassword.matches(Validator.PASSWORD_VALIDATION)) {
            problem = "Password must be 8-20 characters with at least one uppercase letter, one lowercase letter, "
                    + "one digit and one special character (@#$%^&-+=()), and no spaces.";
        } else if (!newPassword.equals(details.getConfirmPassword())) {
            problem = "The new passwords don't match.";
        } else if (newPassword.equals(currentPassword)) {
            problem = "The new password must be different from the current one.";
        }
        if (problem != null) {
            return reply(false, problem);
        }

        int userId = currentUser(request).getId();
        try (Session session = HibernateUtil.getSessionFactory().openSession()) {
            Transaction tx = session.beginTransaction();
            try {
                User user = session.find(User.class, userId);
                if (!PasswordUtil.verify(currentPassword, user.getPassword())) {
                    tx.rollback();
                    return reply(false, "Your current password is incorrect.");
                }
                user.setPassword(PasswordUtil.hash(newPassword));
                new AuthTokenService().revokeAllForUser(session, user,
                        (String) request.getAttribute(BearerTokenFilter.TOKEN_HASH_ATTRIBUTE));
                tx.commit();
                return reply(true, "Password changed. Any other devices have been signed out.");
            } catch (RuntimeException e) {
                if (tx.isActive()) {
                    tx.rollback();
                }
                throw e;
            }
        } catch (RuntimeException e) {
            e.printStackTrace();
            return reply(false, "Couldn't change your password. Please try again.");
        }
    }

    // ---- Address book ----
    // Every change answers with the whole updated list, so the app can show it straight away.

    /** The user's addresses, primary first, then newest first. */
    public String listAddresses(HttpServletRequest request) {
        try (Session session = HibernateUtil.getSessionFactory().openSession()) {
            return addressesReply(session, currentUser(request).getId(), "");
        } catch (RuntimeException e) {
            e.printStackTrace();
            return reply(false, "Couldn't load your addresses. Please try again.");
        }
    }

    /** Saves a new address. The first address, or one sent with "primary": true, becomes the primary one. */
    public String addAddress(AddressRequestDTO details, HttpServletRequest request) {
        if (details == null) {
            return reply(false, "Missing address details.");
        }
        int userId = currentUser(request).getId();
        return changeAddresses(userId, "Couldn't save this address. Please try again.", session -> {
            City city = findCity(session, details.getCityId());
            String problem = validateAddress(details, city);
            if (problem != null) {
                throw new ProfileException(problem);
            }
            List<Address> existing = loadAddresses(session, userId);
            if (existing.size() >= MAX_ADDRESSES) {
                throw new ProfileException("You can save up to " + MAX_ADDRESSES + " addresses. Delete one to add another.");
            }

            Address address = new Address();
            fillAddress(address, details, city);
            address.setUser(session.getReference(User.class, userId));
            if (existing.isEmpty() || Boolean.TRUE.equals(details.getPrimary())) {
                makeOnlyPrimary(session, userId, address);
            }
            session.persist(address);
            return "Address saved.";
        });
    }

    /** Edits one of the user's addresses. "primary": true also makes it the primary address. */
    public String updateAddress(String addressIdParam, AddressRequestDTO details, HttpServletRequest request) {
        if (details == null) {
            return reply(false, "Missing address details.");
        }
        int userId = currentUser(request).getId();
        return changeAddresses(userId, "Couldn't save this address. Please try again.", session -> {
            Address address = findOwnAddress(session, addressIdParam, userId);
            City city = findCity(session, details.getCityId());
            String problem = validateAddress(details, city);
            if (problem != null) {
                throw new ProfileException(problem);
            }
            fillAddress(address, details, city);
            if (Boolean.TRUE.equals(details.getPrimary())) {
                makeOnlyPrimary(session, userId, address);
            }
            return "Address updated.";
        });
    }

    /** Makes one of the user's addresses the primary (default delivery) address. */
    public String setPrimaryAddress(String addressIdParam, HttpServletRequest request) {
        int userId = currentUser(request).getId();
        return changeAddresses(userId, "Couldn't change your default address. Please try again.", session -> {
            makeOnlyPrimary(session, userId, findOwnAddress(session, addressIdParam, userId));
            return "Default address changed.";
        });
    }

    /**
     * Deletes one of the user's addresses. If it was the primary address, the newest remaining one
     * becomes primary. A seller's shop address can't be deleted (the shop still points to it).
     */
    public String deleteAddress(String addressIdParam, HttpServletRequest request) {
        int userId = currentUser(request).getId();
        return changeAddresses(userId, "Couldn't delete this address. Please try again.", session -> {
            Address address = findOwnAddress(session, addressIdParam, userId);
            long shops = session.createQuery("SELECT COUNT(s) FROM Seller s WHERE s.address.id = :addressId", Long.class)
                    .setParameter("addressId", address.getId())
                    .getSingleResult();
            if (shops > 0) {
                throw new ProfileException("This is your shop's address, so it can't be deleted.");
            }

            boolean wasPrimary = address.isPrimary();
            session.remove(address);
            if (wasPrimary) {
                loadAddresses(session, userId).stream()
                        .filter(other -> other != address)
                        .max((a, b) -> Integer.compare(a.getId(), b.getId()))
                        .ifPresent(newest -> newest.setPrimary(true));
            }
            return "Address deleted.";
        });
    }

    // ---- Shared with checkout ----

    /** What's wrong with an address form, or null if it is fine. city is null when the id was unknown. */
    public static String validateAddress(AddressRequestDTO details, City city) {
        String lineOne = trimmed(details.getLineOne());
        String lineTwo = trimmed(details.getLineTwo());
        if (lineOne.isEmpty()) {
            return "Address line 1 is required.";
        }
        if (lineOne.length() > ADDRESS_LINE_MAX || lineTwo.length() > ADDRESS_LINE_MAX) {
            return "Address lines must be " + ADDRESS_LINE_MAX + " characters or fewer.";
        }
        if (city == null) {
            return "Please select your city.";
        }
        if (!trimmed(details.getPostalCode()).matches(Validator.POSTAL_CODE_VALIDATION)) {
            return "Enter a valid 5-digit postal code.";
        }
        return null;
    }

    /** Copies a checked address form into an Address. */
    public static void fillAddress(Address address, AddressRequestDTO details, City city) {
        address.setLineOne(trimmed(details.getLineOne()));
        address.setLineTwo(trimmed(details.getLineTwo()));
        address.setPostalCode(trimmed(details.getPostalCode()));
        address.setCity(city);
    }

    /**
     * Makes target the user's only primary address; target may be new and not saved yet.
     * The flags are changed on the loaded entities (not with a bulk UPDATE), so Hibernate saves
     * exactly what is in memory.
     */
    public static void makeOnlyPrimary(Session session, int userId, Address target) {
        for (Address other : loadAddresses(session, userId)) {
            if (other != target) {
                other.setPrimary(false);
            }
        }
        target.setPrimary(true);
    }

    public static City findCity(Session session, Integer cityId) {
        return cityId == null ? null : session.find(City.class, cityId);
    }

    // ---- Helpers ----

    /** One change to the address book, run in a transaction; answers with the updated list. */
    private String changeAddresses(int userId, String failureMessage, AddressChange change) {
        try (Session session = HibernateUtil.getSessionFactory().openSession()) {
            Transaction tx = session.beginTransaction();
            try {
                String message = change.apply(session);
                tx.commit();
                return addressesReply(session, userId, message);
            } catch (ProfileException e) {
                tx.rollback();
                return reply(false, e.getMessage());
            } catch (RuntimeException e) {
                if (tx.isActive()) {
                    tx.rollback();
                }
                throw e;
            }
        } catch (RuntimeException e) {
            e.printStackTrace();
            return reply(false, failureMessage);
        }
    }

    private Address findOwnAddress(Session session, String addressIdParam, int userId) {
        Address address = addressIdParam != null && addressIdParam.matches("^\\d{1,9}$")
                ? session.createQuery("FROM Address a WHERE a.id = :id AND a.user.id = :userId", Address.class)
                .setParameter("id", Integer.parseInt(addressIdParam))
                .setParameter("userId", userId)
                .uniqueResult()
                : null;
        if (address == null) {
            throw new ProfileException("That address was not found.");
        }
        return address;
    }

    private static List<Address> loadAddresses(Session session, int userId) {
        return session.createQuery(
                        "SELECT a FROM Address a JOIN FETCH a.city WHERE a.user.id = :userId " +
                                "ORDER BY a.primary DESC, a.id DESC", Address.class)
                .setParameter("userId", userId)
                .list();
    }

    private String addressesReply(Session session, int userId, String message) {
        session.clear(); // read the list as it is now in the database
        JsonArray list = new JsonArray();
        for (Address address : loadAddresses(session, userId)) {
            JsonObject json = new JsonObject();
            json.addProperty("id", address.getId());
            json.addProperty("lineOne", address.getLineOne());
            json.addProperty("lineTwo", address.getLineTwo() == null ? "" : address.getLineTwo());
            json.addProperty("cityId", address.getCity().getId());
            json.addProperty("cityName", address.getCity().getName());
            json.addProperty("postalCode", address.getPostalCode() == null ? "" : address.getPostalCode());
            json.addProperty("isPrimary", address.isPrimary());
            list.add(json);
        }
        JsonObject response = new JsonObject();
        response.addProperty("status", true);
        response.addProperty("message", message);
        response.add("addresses", list);
        return AppUtil.GSON.toJson(response);
    }

    private static boolean isSeller(HttpServletRequest request) {
        return Boolean.TRUE.equals(request.getSession().getAttribute("isSeller"));
    }

    private static User currentUser(HttpServletRequest request) {
        return (User) request.getSession().getAttribute("user");
    }

    private static String trimmed(String value) {
        return value == null ? "" : value.trim();
    }

    private static String reply(boolean status, String message) {
        JsonObject response = new JsonObject();
        response.addProperty("status", status);
        response.addProperty("message", message);
        return AppUtil.GSON.toJson(response);
    }

    @FunctionalInterface
    private interface AddressChange {
        /** Makes the change and returns the success message; throws ProfileException to refuse it. */
        String apply(Session session);
    }

    /** A problem the user can fix (address not found, missing field, too many addresses). */
    private static final class ProfileException extends RuntimeException {
        private ProfileException(String message) {
            super(message);
        }
    }
}
