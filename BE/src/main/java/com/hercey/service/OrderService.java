package com.hercey.service;

import com.google.gson.JsonArray;
import com.google.gson.JsonObject;
import com.hercey.entity.*;
import com.hercey.util.AppUtil;
import com.hercey.util.HibernateUtil;
import com.hercey.validation.Validator;
import jakarta.persistence.LockModeType;
import jakarta.servlet.http.HttpServletRequest;
import org.hibernate.HibernateException;
import org.hibernate.Session;
import org.hibernate.Transaction;

import java.time.format.DateTimeFormatter;
import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.Set;

/**
 * Orders for the mobile app's "My orders" screens: list, details and cancel (listOrders, getOrder,
 * cancelOrder), and describe(), which checkout also uses to answer with the order it just placed.
 *
 * createPendingOrder(), completeOrder(), failedOrder() and verifyOrderDetails() further down belong
 * to the web store's PayHere card flow.
 */
public class OrderService {
    public static final String CASH_ON_DELIVERY = "Cash on delivery";
    public static final String CARD_PAYMENT = "Card (PayHere)";

    // What the app shows for an order, worked out from the order and its items' statuses.
    private static final String PROGRESS_PENDING = "PENDING";     // placed, nothing packed yet
    private static final String PROGRESS_PACKING = "PACKING";     // a seller has started on it
    private static final String PROGRESS_DELIVERED = "DELIVERED"; // every item delivered
    private static final String PROGRESS_CANCELLED = "CANCELLED";

    private static final Set<String> DELIVERED_VALUES = Set.of(
            Status.Type.DELIVERED.name(), Status.Type.RECEIVED.name(), Status.Type.COMPLETED.name());
    private static final Set<String> CLOSED_ORDER_VALUES = Set.of(
            Status.Type.CANCELLED.name(), Status.Type.REJECTED.name());
    private static final DateTimeFormatter PLACED_AT_FORMAT =
            DateTimeFormatter.ofPattern("d MMM yyyy, h:mm a", Locale.ENGLISH);

    /** The signed-in user's orders, newest first. */
    public String listOrders(HttpServletRequest request) {
        User user = currentUser(request);
        try (Session session = HibernateUtil.getSessionFactory().openSession()) {
            List<Order> orders = session.createQuery(
                            "SELECT o FROM Order o JOIN FETCH o.status LEFT JOIN FETCH o.deliveryType " +
                                    "WHERE o.user.id = :userId ORDER BY o.id DESC", Order.class)
                    .setParameter("userId", user.getId())
                    .list();
            Map<Integer, List<OrderItem>> itemsByOrder = loadItems(session,
                    orders.stream().map(Order::getId).toList());

            JsonArray list = new JsonArray();
            for (Order order : orders) {
                List<OrderItem> items = itemsByOrder.getOrDefault(order.getId(), List.of());
                JsonObject row = new JsonObject();
                row.addProperty("orderId", order.getId());
                row.addProperty("orderNumber", orderNumber(order));
                row.addProperty("placedAt", placedAt(order));
                row.addProperty("status", progressOf(order, items));
                row.addProperty("itemCount", itemCount(items));
                row.addProperty("total", subtotal(items) + deliveryFee(order));
                row.addProperty("itemSummary", itemSummary(items));
                row.addProperty("image", items.isEmpty() ? null : firstImage(items.get(0)));
                list.add(row);
            }

            JsonObject response = new JsonObject();
            response.addProperty("status", true);
            response.addProperty("message", orders.isEmpty() ? "You haven't placed any orders yet." : "");
            response.add("orders", list);
            return AppUtil.GSON.toJson(response);
        } catch (RuntimeException e) {
            e.printStackTrace();
            return reply(false, "Couldn't load your orders. Please try again.");
        }
    }

    /** One of the signed-in user's orders, with its items. */
    public String getOrder(String orderIdParam, HttpServletRequest request) {
        Integer orderId = parseId(orderIdParam);
        if (orderId == null) {
            return reply(false, "Order not found.");
        }
        User user = currentUser(request);
        try (Session session = HibernateUtil.getSessionFactory().openSession()) {
            Order order = findOwnOrder(session, orderId, user, false);
            if (order == null) {
                return reply(false, "Order not found.");
            }
            List<OrderItem> items = loadItems(session, List.of(orderId)).getOrDefault(orderId, List.of());
            return orderReply("", describe(order, items));
        } catch (RuntimeException e) {
            e.printStackTrace();
            return reply(false, "Couldn't load this order. Please try again.");
        }
    }

    /**
     * Cancels a cash-on-delivery order that no seller has started on yet, and puts its items back
     * in stock. Runs in one transaction, so a failure changes nothing.
     */
    public String cancelOrder(String orderIdParam, HttpServletRequest request) {
        Integer orderId = parseId(orderIdParam);
        if (orderId == null) {
            return reply(false, "Order not found.");
        }
        User user = currentUser(request);
        try (Session session = HibernateUtil.getSessionFactory().openSession()) {
            Transaction tx = session.beginTransaction();
            try {
                Order order = findOwnOrder(session, orderId, user, true);
                if (order == null) {
                    tx.rollback();
                    return reply(false, "Order not found.");
                }

                // Lock the stock rows before reading them, like checkout does, so the quantities
                // we add back to are current.
                List<Integer> stockIds = session.createQuery(
                                "SELECT DISTINCT oi.stock.id FROM OrderItem oi WHERE oi.order.id = :orderId", Integer.class)
                        .setParameter("orderId", orderId)
                        .list();
                if (!stockIds.isEmpty()) {
                    session.createQuery("FROM Stock s WHERE s.id IN :ids ORDER BY s.id", Stock.class)
                            .setParameter("ids", stockIds)
                            .setLockMode(LockModeType.PESSIMISTIC_WRITE)
                            .list();
                }
                List<OrderItem> items = loadItems(session, List.of(orderId)).getOrDefault(orderId, List.of());

                String refusal = cancelRefusal(order, items);
                if (refusal != null) {
                    tx.rollback();
                    return reply(false, refusal);
                }

                Status cancelled = statusOf(session, Status.Type.CANCELLED);
                order.setStatus(cancelled);
                for (OrderItem item : items) {
                    Stock stock = item.getStock();
                    stock.setQuantity(stock.getQuantity() + item.getQuantity());
                    item.setStatus(cancelled);
                }
                tx.commit();
                return orderReply("Order cancelled.", describe(order, items));
            } catch (RuntimeException e) {
                if (tx.isActive()) {
                    tx.rollback();
                }
                throw e;
            }
        } catch (RuntimeException e) {
            e.printStackTrace();
            return reply(false, "Couldn't cancel this order. Please try again.");
        }
    }

    /**
     * The order as the app shows it. The items must have their stock and product loaded and the
     * session must still be open (product images load on first use).
     */
    public JsonObject describe(Order order, List<OrderItem> items) {
        double subtotal = subtotal(items);
        double deliveryFee = deliveryFee(order);

        JsonArray lines = new JsonArray();
        for (OrderItem item : items) {
            Product product = item.getStock().getProduct();
            double price = unitPrice(item);
            JsonObject line = new JsonObject();
            line.addProperty("orderItemId", item.getId());
            line.addProperty("productId", product.getId());
            line.addProperty("title", product.getTitle());
            line.addProperty("image", firstImage(item));
            line.addProperty("qty", item.getQuantity());
            line.addProperty("price", price);
            line.addProperty("lineTotal", price * item.getQuantity());
            line.addProperty("status", item.getStatus() == null ? Status.Type.PENDING.name() : item.getStatus().getValue());
            lines.add(line);
        }

        JsonObject described = new JsonObject();
        described.addProperty("orderId", order.getId());
        described.addProperty("orderNumber", orderNumber(order));
        described.addProperty("placedAt", placedAt(order));
        described.addProperty("status", progressOf(order, items));
        described.addProperty("canCancel", cancelRefusal(order, items) == null);
        described.addProperty("paymentMethod", order.getPaymentMethod() == null ? "Not recorded" : order.getPaymentMethod());
        described.addProperty("itemCount", itemCount(items));
        described.addProperty("subtotal", subtotal);
        described.addProperty("deliveryType", order.getDeliveryType() == null ? "" : order.getDeliveryType().getName());
        described.addProperty("deliveryFee", deliveryFee);
        described.addProperty("total", subtotal + deliveryFee);
        described.addProperty("address", order.getDeliveryAddress() == null ? "" : order.getDeliveryAddress());
        described.add("items", lines);
        return described;
    }

    /** Why the order can't be cancelled, or null if it can. */
    private String cancelRefusal(Order order, List<OrderItem> items) {
        String progress = progressOf(order, items);
        if (PROGRESS_CANCELLED.equals(progress)) {
            return "This order is already cancelled.";
        }
        if (!CASH_ON_DELIVERY.equals(order.getPaymentMethod())) {
            return "Only cash-on-delivery orders can be cancelled in the app.";
        }
        if (!PROGRESS_PENDING.equals(progress)) {
            return "This order is already being packed, so it can't be cancelled.";
        }
        return null;
    }

    private String progressOf(Order order, List<OrderItem> items) {
        if (order.getStatus() != null && CLOSED_ORDER_VALUES.contains(order.getStatus().getValue())) {
            return PROGRESS_CANCELLED;
        }
        boolean allDelivered = !items.isEmpty();
        boolean started = false;
        for (OrderItem item : items) {
            String value = item.getStatus() == null ? Status.Type.PENDING.name() : item.getStatus().getValue();
            if (!DELIVERED_VALUES.contains(value)) {
                allDelivered = false;
            }
            if (!Status.Type.PENDING.name().equals(value)) {
                started = true;
            }
        }
        if (allDelivered) {
            return PROGRESS_DELIVERED;
        }
        return started ? PROGRESS_PACKING : PROGRESS_PENDING;
    }

    /**
     * The order if it belongs to the user, else null. With lock, the row is locked (SELECT ... FOR UPDATE);
     * that query has no joins because PostgreSQL can't lock the nullable side of an outer join.
     */
    private Order findOwnOrder(Session session, int orderId, User user, boolean lock) {
        if (lock) {
            return session.createQuery("FROM Order o WHERE o.id = :orderId AND o.user.id = :userId", Order.class)
                    .setParameter("orderId", orderId)
                    .setParameter("userId", user.getId())
                    .setLockMode(LockModeType.PESSIMISTIC_WRITE)
                    .uniqueResult();
        }
        return session.createQuery(
                        "SELECT o FROM Order o JOIN FETCH o.status LEFT JOIN FETCH o.deliveryType " +
                                "WHERE o.id = :orderId AND o.user.id = :userId", Order.class)
                .setParameter("orderId", orderId)
                .setParameter("userId", user.getId())
                .uniqueResult();
    }

    /** The items of the given orders, grouped by order id, with stock, product and status loaded. */
    private Map<Integer, List<OrderItem>> loadItems(Session session, List<Integer> orderIds) {
        Map<Integer, List<OrderItem>> byOrder = new LinkedHashMap<>();
        if (orderIds.isEmpty()) {
            return byOrder;
        }
        List<OrderItem> items = session.createQuery(
                        "SELECT oi FROM OrderItem oi JOIN FETCH oi.stock s JOIN FETCH s.product " +
                                "LEFT JOIN FETCH oi.status WHERE oi.order.id IN :orderIds ORDER BY oi.id", OrderItem.class)
                .setParameter("orderIds", orderIds)
                .list();
        for (OrderItem item : items) {
            byOrder.computeIfAbsent(item.getOrder().getId(), id -> new ArrayList<>()).add(item);
        }
        return byOrder;
    }

    private Status statusOf(Session session, Status.Type type) {
        return session.createNamedQuery("Status.findByValue", Status.class)
                .setParameter("value", type.name())
                .getSingleResult();
    }

    private static String orderNumber(Order order) {
        return String.format("#%05d", order.getId());
    }

    private static String placedAt(Order order) {
        return order.getCreatedAt() == null ? "" : order.getCreatedAt().format(PLACED_AT_FORMAT);
    }

    /** "Jaf Tea" for a one-line order, "Jaf Tea and 2 more" otherwise. */
    private static String itemSummary(List<OrderItem> items) {
        if (items.isEmpty()) {
            return "";
        }
        String first = items.get(0).getStock().getProduct().getTitle();
        return items.size() == 1 ? first : first + " and " + (items.size() - 1) + " more";
    }

    private static String firstImage(OrderItem item) {
        List<String> images = item.getStock().getProduct().getImages();
        return images == null || images.isEmpty() ? null : images.get(0);
    }

    // Orders placed before prices were saved on the order fall back to today's stock price.
    private static double unitPrice(OrderItem item) {
        return item.getUnitPrice() != null ? item.getUnitPrice() : item.getStock().getPrice();
    }

    private static double deliveryFee(Order order) {
        if (order.getDeliveryFee() != null) {
            return order.getDeliveryFee();
        }
        return order.getDeliveryType() == null ? 0 : order.getDeliveryType().getPrice();
    }

    private static double subtotal(List<OrderItem> items) {
        return items.stream().mapToDouble(item -> unitPrice(item) * item.getQuantity()).sum();
    }

    private static int itemCount(List<OrderItem> items) {
        return items.stream().mapToInt(OrderItem::getQuantity).sum();
    }

    private static Integer parseId(String value) {
        return value != null && value.matches("^\\d{1,9}$") ? Integer.valueOf(value) : null;
    }

    private static User currentUser(HttpServletRequest request) {
        return (User) request.getSession().getAttribute("user");
    }

    private static String orderReply(String message, JsonObject order) {
        JsonObject response = new JsonObject();
        response.addProperty("status", true);
        response.addProperty("message", message);
        response.add("order", order);
        return AppUtil.GSON.toJson(response);
    }

    private static String reply(boolean status, String message) {
        JsonObject response = new JsonObject();
        response.addProperty("status", status);
        response.addProperty("message", message);
        return AppUtil.GSON.toJson(response);
    }

    // ---- PayHere card checkout (web store) ----

    public Order createPendingOrder(User user, Session hibernateSession) {
        Status pendingStatus = hibernateSession.createNamedQuery("Status.findByValue", Status.class)
                .setParameter("value", String.valueOf(Status.Type.PENDING))
                .getSingleResult();
        Order order = new Order();
        order.setUser(user);
        order.setStatus(pendingStatus);
        order.setPaymentMethod(CARD_PAYMENT);

        hibernateSession.persist(order);

        List<Cart> cartList = hibernateSession.createQuery("FROM Cart c WHERE c.user=:user", Cart.class)
                .setParameter("user", user)
                .getResultList();
        for (Cart cart : cartList) {
            OrderItem orderItem = new OrderItem();
            orderItem.setOrder(order);
            orderItem.setQuantity(cart.getQty());
            orderItem.setUnitPrice(cart.getStock().getPrice());
            orderItem.setRating(AppUtil.DEFAULT_RATING_VALUE);
            orderItem.setStock(cart.getStock());
            orderItem.setSeller(cart.getStock().getProduct().getSeller());
            orderItem.setStatus(pendingStatus);
            hibernateSession.persist(orderItem);
        }
        hibernateSession.beginTransaction().commit();
        return order;
    }

    public void completeOrder(String orderId) {
        int oId = Integer.parseInt(orderId.replaceAll(Validator.NON_DIGIT_PATTERN, ""));

        try (Session hibernateSession = HibernateUtil.getSessionFactory().openSession()) {
            Transaction transaction = hibernateSession.beginTransaction();
            try {
                Order order = hibernateSession.find(Order.class, oId);
                if (order == null) {
                    throw new RuntimeException("Order not found for Order ID: " + oId);
                }
                // update stock quantity
                List<OrderItem> orderItems = order.getOrderItems();
                if (orderItems != null && !orderItems.isEmpty()) {
                    for (OrderItem orderItem : orderItems) {
                        Stock stock = orderItem.getStock();
                        int updatedQty = stock.getQuantity() - orderItem.getQuantity();
                        if (updatedQty < 0) {
                            throw new RuntimeException("Insufficient stock for product: " + stock.getProduct().getTitle());
                        }
                        stock.setQuantity(updatedQty);
                        hibernateSession.merge(stock);
                    }
                }

                // update order status
                Status completedStatus = hibernateSession.createNamedQuery("Status.findByValue", Status.class)
                        .setParameter("value", String.valueOf(Status.Type.COMPLETED))
                        .getSingleResult();
                order.setStatus(completedStatus);
                hibernateSession.merge(order);

                // remove cart items
                List<Cart> cartList = hibernateSession.createQuery("FROM Cart c WHERE c.user=:user", Cart.class)
                        .setParameter("user", order.getUser())
                        .getResultList();
                for (Cart cart : cartList) {
                    hibernateSession.remove(cart); // completely remove from db
                }
                transaction.commit();
            } catch (HibernateException e) {
                transaction.rollback();
                throw new RuntimeException("Failed to complete order: " + e.getMessage(), e);
            }
        }
    }

    public void failedOrder(String orderId) {
        int oId = Integer.parseInt(orderId.replaceAll(Validator.NON_DIGIT_PATTERN, ""));
        try (Session hibernateSession = HibernateUtil.getSessionFactory().openSession()) {
            Transaction transaction = hibernateSession.beginTransaction();
            try {
                Order order = hibernateSession.find(Order.class, oId);
                if (order == null) {
                    throw new RuntimeException("Order not foud for Order Id: " + oId);
                }
                Status rejectedStatus = hibernateSession.createNamedQuery("Status.findByValue", Status.class)
                        .setParameter("value", String.valueOf(Status.Type.REJECTED)).getSingleResult();
                order.setStatus(rejectedStatus);
                hibernateSession.merge(order);
                transaction.commit();
            } catch (HibernateException e) {
                transaction.rollback();
                throw new RuntimeException("Failed to reject order: " + oId);
            }
        }
    }

    public String verifyOrderDetails(String orderId){
        JsonObject responseObject = new JsonObject();
        boolean status = false;
        String message = "";
        int oId = Integer.parseInt(orderId.replaceAll(Validator.NON_DIGIT_PATTERN,""));
        Session hibernateSession = HibernateUtil.getSessionFactory().openSession();
        Order order = hibernateSession.find(Order.class, oId);
        if(order==null){
            message="Incorrect oder details. Please check credentials!";
        }else{
            if(order.getStatus().getValue().equals(String.valueOf(Status.Type.COMPLETED))){
                status=true;
            }
        }
        hibernateSession.close();
        responseObject.addProperty("status", status);
        responseObject.addProperty("message", message);
        return AppUtil.GSON.toJson(responseObject);
    }
}
