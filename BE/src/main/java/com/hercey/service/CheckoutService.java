package com.hercey.service;

import com.google.gson.JsonArray;
import com.google.gson.JsonObject;
import com.hercey.dto.*;
import com.hercey.entity.*;
import com.hercey.util.AppUtil;
import com.hercey.util.Env;
import com.hercey.util.HibernateUtil;
import com.hercey.util.PayHereUtil;
import com.hercey.validation.Validator;
import jakarta.persistence.LockModeType;
import jakarta.servlet.http.HttpServletRequest;
import org.hibernate.Session;
import org.hibernate.Transaction;

import java.util.List;

/**
 * Checkout for the mobile app (cash on delivery): getSummary() prices the cart for the checkout
 * screen and placeCashOnDeliveryOrder() turns the cart into an order.
 *
 * processCheckout() below is the older PayHere card flow of the Hercey web store. It is kept for
 * reference; the mobile app does not use it.
 */
public class CheckoutService {
    private static final String PAYMENT_METHOD = "Cash on delivery";
    private static final int ADDRESS_LINE_MAX = 45; // size of address.line_one / line_two

    private final OrderService orderService = new OrderService();

    /** Prices for the checkout screen: subtotal, and the delivery fee and total once a city is known. */
    public String getSummary(String cityIdParam, HttpServletRequest request) {
        User user = currentUser(request);
        try (Session session = HibernateUtil.getSessionFactory().openSession()) {
            List<Cart> cartItems = loadCartItems(session, user);
            if (cartItems.isEmpty()) {
                return reply(false, "Your cart is empty.");
            }

            double subtotal = subtotal(cartItems);
            JsonObject response = new JsonObject();
            response.addProperty("status", true);
            response.addProperty("message", "");
            response.addProperty("itemCount", itemCount(cartItems));
            response.addProperty("subtotal", subtotal);

            City city = cityIdParam != null && cityIdParam.matches("^\\d{1,6}$")
                    ? session.find(City.class, Integer.parseInt(cityIdParam))
                    : null;
            if (city != null) {
                DeliveryType delivery = deliveryTypeFor(session, cartItems, city);
                response.addProperty("deliveryType", delivery.getName());
                response.addProperty("deliveryFee", delivery.getPrice());
                response.addProperty("total", subtotal + delivery.getPrice());
            }
            return AppUtil.GSON.toJson(response);
        } catch (RuntimeException e) {
            e.printStackTrace();
            return reply(false, "Couldn't load your order summary. Please try again.");
        }
    }

    /**
     * Places a cash-on-delivery order from the user's cart, in one transaction:
     * saves the order and its items, takes the quantities out of stock and empties the cart.
     * If anything fails (e.g. an item sold out meanwhile) nothing is changed.
     */
    public String placeCashOnDeliveryOrder(PlaceOrderRequestDTO details, HttpServletRequest request) {
        if (details == null) {
            return reply(false, "Missing delivery details.");
        }
        User sessionUser = currentUser(request);

        try (Session session = HibernateUtil.getSessionFactory().openSession()) {
            Transaction tx = session.beginTransaction();
            try {
                User user = session.find(User.class, sessionUser.getId());

                // Lock the stock rows first (SELECT ... FOR UPDATE), so two orders placed at the
                // same moment can't both buy the last items.
                List<Integer> stockIds = session.createQuery(
                                "SELECT c.stock.id FROM Cart c WHERE c.user.id = :userId ORDER BY c.stock.id", Integer.class)
                        .setParameter("userId", user.getId())
                        .list();
                if (stockIds.isEmpty()) {
                    throw new CheckoutException("Your cart is empty.");
                }
                session.createQuery("FROM Stock s WHERE s.id IN :ids ORDER BY s.id", Stock.class)
                        .setParameter("ids", stockIds)
                        .setLockMode(LockModeType.PESSIMISTIC_WRITE)
                        .list();

                List<Cart> cartItems = loadCartItems(session, user);
                for (Cart item : cartItems) {
                    Stock stock = item.getStock();
                    if (item.getQty() > stock.getQuantity()) {
                        String title = stock.getProduct().getTitle();
                        throw new CheckoutException(stock.getQuantity() > 0
                                ? "Only " + stock.getQuantity() + " left of " + title + ". Lower the quantity in your cart and try again."
                                : title + " is now out of stock. Remove it from your cart and try again.");
                    }
                }

                Address address = resolveAddress(session, user, details);
                DeliveryType delivery = deliveryTypeFor(session, cartItems, address.getCity());
                Status pending = session.createNamedQuery("Status.findByValue", Status.class)
                        .setParameter("value", String.valueOf(Status.Type.PENDING))
                        .getSingleResult();
                double subtotal = subtotal(cartItems);
                int itemCount = itemCount(cartItems);

                Order order = new Order();
                order.setUser(user);
                order.setStatus(pending); // the seller moves it on (packing, delivered) from the seller dashboard
                order.setDeliveryType(delivery);
                session.persist(order);

                JsonArray lines = new JsonArray();
                for (Cart item : cartItems) {
                    Stock stock = item.getStock();

                    OrderItem orderItem = new OrderItem();
                    orderItem.setOrder(order);
                    orderItem.setStock(stock);
                    orderItem.setSeller(stock.getProduct().getSeller());
                    orderItem.setQuantity(item.getQty());
                    orderItem.setRating(AppUtil.DEFAULT_RATING_VALUE);
                    orderItem.setStatus(pending);
                    session.persist(orderItem);

                    stock.setQuantity(stock.getQuantity() - item.getQty());
                    session.remove(item);

                    JsonObject line = new JsonObject();
                    line.addProperty("productId", stock.getProduct().getId());
                    line.addProperty("title", stock.getProduct().getTitle());
                    line.addProperty("qty", item.getQty());
                    line.addProperty("price", stock.getPrice());
                    line.addProperty("lineTotal", stock.getPrice() * item.getQty());
                    lines.add(line);
                }
                tx.commit();

                JsonObject placed = new JsonObject();
                placed.addProperty("orderId", order.getId());
                placed.addProperty("orderNumber", String.format("#%05d", order.getId()));
                placed.addProperty("orderStatus", pending.getValue());
                placed.addProperty("paymentMethod", PAYMENT_METHOD);
                placed.addProperty("itemCount", itemCount);
                placed.addProperty("subtotal", subtotal);
                placed.addProperty("deliveryType", delivery.getName());
                placed.addProperty("deliveryFee", delivery.getPrice());
                placed.addProperty("total", subtotal + delivery.getPrice());
                placed.addProperty("address", formatAddress(address));
                placed.add("items", lines);

                JsonObject response = new JsonObject();
                response.addProperty("status", true);
                response.addProperty("message", "Order placed.");
                response.add("order", placed);
                return AppUtil.GSON.toJson(response);
            } catch (CheckoutException e) {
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
            return reply(false, "Couldn't place your order. Please try again.");
        }
    }

    /** One of the user's saved addresses, or a new one from the form (saved as the primary address). */
    private Address resolveAddress(Session session, User user, PlaceOrderRequestDTO details) {
        if (details.getAddressId() != null) {
            Address saved = session.createQuery(
                            "SELECT a FROM Address a JOIN FETCH a.city WHERE a.id = :id AND a.user.id = :userId", Address.class)
                    .setParameter("id", details.getAddressId())
                    .setParameter("userId", user.getId())
                    .uniqueResult();
            if (saved == null) {
                throw new CheckoutException("That address was not found. Please choose another one.");
            }
            return saved;
        }

        String lineOne = trimmed(details.getLineOne());
        String lineTwo = trimmed(details.getLineTwo());
        String postalCode = trimmed(details.getPostalCode());
        if (lineOne.isEmpty()) {
            throw new CheckoutException("Address line 1 is required.");
        }
        if (lineOne.length() > ADDRESS_LINE_MAX || lineTwo.length() > ADDRESS_LINE_MAX) {
            throw new CheckoutException("Address lines must be " + ADDRESS_LINE_MAX + " characters or fewer.");
        }
        City city = details.getCityId() == null ? null : session.find(City.class, details.getCityId());
        if (city == null) {
            throw new CheckoutException("Please select your city.");
        }
        if (!postalCode.matches(Validator.POSTAL_CODE_VALIDATION)) {
            throw new CheckoutException("Enter a valid 5-digit postal code.");
        }

        session.createMutationQuery("UPDATE Address a SET a.primary = false WHERE a.user.id = :userId AND a.primary = true")
                .setParameter("userId", user.getId())
                .executeUpdate();
        Address address = new Address();
        address.setLineOne(lineOne);
        address.setLineTwo(lineTwo);
        address.setPostalCode(postalCode);
        address.setCity(city);
        address.setUser(user);
        address.setPrimary(true);
        session.persist(address);
        return address;
    }

    /** "Within City" when every seller ships from the delivery city, otherwise "Out of City". */
    private DeliveryType deliveryTypeFor(Session session, List<Cart> cartItems, City deliveryCity) {
        boolean withinCity = true;
        for (Cart item : cartItems) {
            City sellerCity = sellerCity(session, item.getStock().getProduct().getSeller());
            if (sellerCity == null || sellerCity.getId() != deliveryCity.getId()) {
                withinCity = false;
                break;
            }
        }
        DeliveryType.Value type = withinCity ? DeliveryType.Value.WITHIN_CITY : DeliveryType.Value.OUT_OF_CITY;
        return session.createNamedQuery("DeliveryType.findByName", DeliveryType.class)
                .setParameter("name", type.getDisplayName())
                .getSingleResult();
    }

    /** The city a seller ships from: the shop address, or else the seller's primary address. */
    private City sellerCity(Session session, Seller seller) {
        if (seller == null) {
            return null;
        }
        Address address = seller.getAddress();
        if (address == null) {
            address = session.createQuery("FROM Address a WHERE a.user = :user AND a.primary = true", Address.class)
                    .setParameter("user", seller.getUser())
                    .setMaxResults(1)
                    .uniqueResult();
        }
        return address == null ? null : address.getCity();
    }

    private List<Cart> loadCartItems(Session session, User user) {
        return session.createQuery(
                        "SELECT c FROM Cart c JOIN FETCH c.stock s JOIN FETCH s.product " +
                                "WHERE c.user.id = :userId ORDER BY c.id", Cart.class)
                .setParameter("userId", user.getId())
                .list();
    }

    private double subtotal(List<Cart> cartItems) {
        return cartItems.stream().mapToDouble(item -> item.getStock().getPrice() * item.getQty()).sum();
    }

    private int itemCount(List<Cart> cartItems) {
        return cartItems.stream().mapToInt(Cart::getQty).sum();
    }

    private String formatAddress(Address address) {
        StringBuilder text = new StringBuilder(address.getLineOne());
        if (address.getLineTwo() != null && !address.getLineTwo().isBlank()) {
            text.append(", ").append(address.getLineTwo());
        }
        text.append(", ").append(address.getCity().getName());
        if (address.getPostalCode() != null && !address.getPostalCode().isBlank()) {
            text.append(" ").append(address.getPostalCode());
        }
        return text.toString();
    }

    private String trimmed(String value) {
        return value == null ? "" : value.trim();
    }

    private User currentUser(HttpServletRequest request) {
        return (User) request.getSession().getAttribute("user");
    }

    private String reply(boolean status, String message) {
        JsonObject response = new JsonObject();
        response.addProperty("status", status);
        response.addProperty("message", message);
        return AppUtil.GSON.toJson(response);
    }

    /** A problem the shopper can fix (empty cart, missing address field, not enough stock). */
    private static final class CheckoutException extends RuntimeException {
        private CheckoutException(String message) {
            super(message);
        }
    }

    // ---- PayHere card checkout (web store) ----

    public String processCheckout(CheckoutRequestDTO requestDTO, HttpServletRequest request) {
        JsonObject responseObject = new JsonObject();
        boolean status = false;
        String message = "";

        Session hibernateSession = HibernateUtil.getSessionFactory().openSession();
        User sessionUser = (User) request.getSession().getAttribute("user");
        if (sessionUser == null) {
            message = "Session expired. Please login again and try!";
        } else {
            User dbUser = hibernateSession.find(User.class, sessionUser.getId());
            if (requestDTO.isCurrentAddress()) {
                Address address = hibernateSession.createQuery("FROM Address a WHERE a.user=:user AND a.primary=:primary", Address.class)
                        .setParameter("user", dbUser)
                        .setParameter("primary", requestDTO.isCurrentAddress())
                        .getSingleResultOrNull();
                if (address == null) {
                    message = "Address not found. Please check again!";
                } else {

                    // Order pending method call here
                    Order pendingOrder = orderService.createPendingOrder(dbUser, hibernateSession);
                    PayHereDTO paymentDetails = createPaymentDetails(hibernateSession, pendingOrder);
                    responseObject.add("paymentDetails",AppUtil.GSON.toJsonTree(paymentDetails));
                    status = true;
                }
            } else {
                if (requestDTO.getFirstName().isBlank()) {
                    message = "First Name is required!";
                } else if (requestDTO.getLastName().isBlank()) {
                    message = "Last Name is required!";
                } else if (requestDTO.getCitySelect() == AppUtil.DEFAULT_SELECTOR_VALUE) {
                    message = "Please select a city!";
                } else if (requestDTO.getLineOne().isBlank()) {
                    message = "Address line one is required!";
                } else if (requestDTO.getPostalCode().isBlank()) {
                    message = "Postal code is required!";
                } else if (!requestDTO.getPostalCode().matches(Validator.POSTAL_CODE_VALIDATION)) {
                    message = "Enter a valid postal code!";
                } else if (requestDTO.getMobile().isBlank()) {
                    message = "Mobile number is required!";
                } else if (!requestDTO.getMobile().matches(Validator.MOBILE_VALIDATION)) {
                    message = "Enter a valid mobile number!";
                } else {
                    City city = hibernateSession.find(City.class, requestDTO.getCitySelect());
                    if (city == null) {
                        message = "City not found. Select correct city!";
                    } else {
                        Address existingPrimary = hibernateSession.createQuery("FROM Address a WHERE a.user=:user AND a.primary=:primary", Address.class)
                                .setParameter("user", dbUser)
                                .setParameter("primary", true)
                                .getSingleResultOrNull();
                        if (existingPrimary != null) { // primary address already exists.
                            existingPrimary.setPrimary(false);
                            hibernateSession.merge(existingPrimary);
                        }
                        Address address = new Address();
                        address.setPrimary(true);
                        address.setLineOne(requestDTO.getLineOne());
                        address.setLineTwo(requestDTO.getLineTwo());
                        address.setPostalCode(requestDTO.getPostalCode());
                        address.setCity(city);
                        address.setUser(dbUser);
                        hibernateSession.persist(address);
                        // Order pending method call here
                        Order pendingOrder = orderService.createPendingOrder(dbUser, hibernateSession);
                        PayHereDTO paymentDetails = createPaymentDetails(hibernateSession, pendingOrder);
                        responseObject.add("paymentDetails",AppUtil.GSON.toJsonTree(paymentDetails));
                        status = true;
                    }
                }
            }
        }
        hibernateSession.beginTransaction().commit();
        hibernateSession.close();

        responseObject.addProperty("status", status);
        responseObject.addProperty("message", message);
        return AppUtil.GSON.toJson(responseObject);
    }



    private PayHereDTO createPaymentDetails(Session hibernateSession, Order o) {
        String orderId = "000" + o.getId();
        String returnURL = Env.get("app.public.url") + "/api/payments/return";
        String cancelURL = Env.get("app.public.url") + "/api/payments/cancel";
        String notifyURL = Env.get("app.public.url") + "/api/payments/notify";

        Order order = hibernateSession.find(Order.class, o.getId());
        User user = hibernateSession.find(User.class, order.getUser().getId());
        Address address = hibernateSession.createQuery("FROM Address a WHERE a.user=:user AND a.primary=:primary", Address.class)
                .setParameter("user", user)
                .setParameter("primary", true)
                .getSingleResult();

        StringBuilder userAddress = new StringBuilder(address.getLineOne());
        if (!address.getLineTwo().isBlank()) {
            userAddress.append(",").append(address.getLineTwo());
        }

        StringBuilder items = new StringBuilder();
        double amount = 0;
        List<OrderItem> orderItems = hibernateSession.createQuery("FROM OrderItem oi WHERE oi.order=:order", OrderItem.class)
                .setParameter("order", order)
                .getResultList();

        DeliveryType withinCity = hibernateSession.createNamedQuery("DeliveryType.findByName", DeliveryType.class)
                .setParameter("name", DeliveryType.Value.WITHIN_CITY.getDisplayName()).getSingleResult();
        DeliveryType outOfCity = hibernateSession.createNamedQuery("DeliveryType.findByName", DeliveryType.class)
                .setParameter("name", DeliveryType.Value.OUT_OF_CITY.getDisplayName()).getSingleResult();

        for (OrderItem orderItem : orderItems) {
            if (!items.isEmpty()) {
                items.append(",");
            }
            items.append(orderItem.getStock().getProduct().getTitle())
                    .append(" x ")
                    .append(orderItem.getQuantity());
            amount += orderItem.getStock().getPrice() * orderItem.getQuantity();
            User seller = orderItem.getSeller().getUser();
            Address sellerAddress = hibernateSession.createQuery("FROM Address a WHERE a.user=:user AND a.primary=true", Address.class)
                    .setParameter("user", seller)
                    .getSingleResultOrNull();
            if (sellerAddress != null) {
                if (address.getCity().getName().equals(sellerAddress.getCity().getName())) {
                    amount += withinCity.getPrice();
                } else {
                    amount += outOfCity.getPrice();
                }
            }
        }
//
        String hashValue = PayHereUtil.generateHash(orderId, amount);
        PayHereDTO payHereDTO = new PayHereDTO();
        payHereDTO.setSandbox(true);
        payHereDTO.setMerchant_id(PayHereUtil.getMerchantId());
        payHereDTO.setReturn_url(returnURL);
        payHereDTO.setCancel_url(cancelURL);
        payHereDTO.setNotify_url(notifyURL);
        payHereDTO.setOrder_id(orderId);
        payHereDTO.setItems(items.toString());
        payHereDTO.setAmount(String.format(java.util.Locale.US, "%.2f", amount));
        payHereDTO.setCurrency(PayHereUtil.APP_CURRENCY);
        payHereDTO.setHash(hashValue);
        payHereDTO.setFirst_name(user.getFirstName());
        payHereDTO.setLast_name(user.getLastName());
        payHereDTO.setEmail(user.getEmail());
        payHereDTO.setPhone(user.getMobile());
        payHereDTO.setAddress(userAddress.toString());
        payHereDTO.setCity(address.getCity().getName());
        payHereDTO.setCountry(PayHereUtil.APP_COUNTRY);
        return payHereDTO;
    }
}
