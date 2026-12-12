package com.hercey.service;

import com.google.gson.JsonObject;
import com.hercey.dto.CartDTO;
import com.hercey.entity.Cart;
import com.hercey.entity.Status;
import com.hercey.entity.Stock;
import com.hercey.entity.User;
import com.hercey.util.AppUtil;
import com.hercey.util.HibernateUtil;
import jakarta.servlet.http.HttpServletRequest;
import org.hibernate.Session;
import org.hibernate.Transaction;

import java.util.ArrayList;
import java.util.List;

/**
 * Cart of the signed-in user. Each row in the "cart" table is one stock batch and a quantity.
 *
 * All endpoints are @IsUser, so the user is always present (BearerTokenFilter puts it in the session).
 * Every change checks that the cart row belongs to that user, so nobody can edit another user's cart.
 */
public class CartService {
    private static final int MAX_DIGITS = 6; // quantities and ids beyond 999,999 are rejected as invalid

    public String addToCart(String productIdParam, String qtyParam, HttpServletRequest request) {
        Integer productId = parsePositiveInt(productIdParam);
        Integer qty = parsePositiveInt(qtyParam);
        if (productId == null) {
            return reply(false, "Invalid product id.");
        }
        if (qty == null) {
            return reply(false, "Quantity must be at least 1.");
        }

        User user = currentUser(request);
        try (Session session = HibernateUtil.getSessionFactory().openSession()) {
            // An approved batch of this product, preferring one that still has stock.
            Stock stock = session.createQuery(
                            "FROM Stock s WHERE s.product.id = :productId AND s.status.value = :approved " +
                                    "ORDER BY CASE WHEN s.quantity > 0 THEN 0 ELSE 1 END, s.id", Stock.class)
                    .setParameter("productId", productId)
                    .setParameter("approved", String.valueOf(Status.Type.APPROVED))
                    .setMaxResults(1)
                    .uniqueResult();
            if (stock == null) {
                return reply(false, "Product not found.");
            }
            if (stock.getQuantity() <= 0) {
                return reply(false, "This product is out of stock.");
            }

            Cart existing = session.createQuery("FROM Cart c WHERE c.user.id = :userId AND c.stock.id = :stockId", Cart.class)
                    .setParameter("userId", user.getId())
                    .setParameter("stockId", stock.getId())
                    .uniqueResult();
            int inCart = existing == null ? 0 : existing.getQty();
            if (inCart + qty > stock.getQuantity()) {
                return reply(false, inCart > 0
                        ? "Only " + stock.getQuantity() + " in stock, and you already have " + inCart + " in your cart."
                        : "Only " + stock.getQuantity() + " in stock.");
            }

            Transaction tx = session.beginTransaction();
            try {
                if (existing == null) {
                    Cart cart = new Cart();
                    cart.setUser(session.getReference(User.class, user.getId()));
                    cart.setStock(stock);
                    cart.setQty(qty);
                    session.persist(cart);
                } else {
                    existing.setQty(inCart + qty);
                }
                tx.commit();
            } catch (RuntimeException e) {
                tx.rollback();
                throw e;
            }
            return reply(true, existing == null ? "Added to cart." : "Cart updated.");
        } catch (RuntimeException e) {
            e.printStackTrace();
            return reply(false, "Couldn't update your cart. Please try again.");
        }
    }

    public String loadCart(HttpServletRequest request) {
        User user = currentUser(request);
        try (Session session = HibernateUtil.getSessionFactory().openSession()) {
            List<Cart> rows = session.createQuery(
                            "SELECT c FROM Cart c JOIN FETCH c.stock s JOIN FETCH s.product p " +
                                    "WHERE c.user.id = :userId ORDER BY c.id", Cart.class)
                    .setParameter("userId", user.getId())
                    .list();

            List<CartDTO> items = new ArrayList<>();
            for (Cart row : rows) {
                Stock stock = row.getStock();
                CartDTO dto = new CartDTO();
                dto.setCartId(row.getId());
                dto.setProductId(stock.getProduct().getId());
                dto.setStockId(stock.getId());
                dto.setTitle(stock.getProduct().getTitle());
                dto.setPrice(stock.getPrice());
                dto.setQty(row.getQty());
                dto.setAvailableQty(stock.getQuantity());
                dto.setImages(new ArrayList<>(stock.getProduct().getImages())); // copy: loaded before the session closes
                items.add(dto);
            }

            // An empty cart is a normal answer, not an error.
            JsonObject response = new JsonObject();
            response.addProperty("status", true);
            response.addProperty("message", items.isEmpty() ? "Your cart is empty." : "");
            response.add("cartList", AppUtil.GSON.toJsonTree(items));
            return AppUtil.GSON.toJson(response);
        } catch (RuntimeException e) {
            e.printStackTrace();
            return reply(false, "Couldn't load your cart. Please try again.");
        }
    }

    public String updateQuantity(String cartIdParam, String qtyParam, HttpServletRequest request) {
        Integer cartId = parsePositiveInt(cartIdParam);
        Integer qty = parsePositiveInt(qtyParam);
        if (cartId == null) {
            return reply(false, "Invalid cart item.");
        }
        if (qty == null) {
            return reply(false, "Quantity must be at least 1. Use remove to take an item out.");
        }

        User user = currentUser(request);
        try (Session session = HibernateUtil.getSessionFactory().openSession()) {
            Cart cart = findOwnCartRow(session, cartId, user);
            if (cart == null) {
                return reply(false, "This item is no longer in your cart.");
            }
            int available = cart.getStock().getQuantity();
            if (qty > available) {
                return reply(false, available > 0 ? "Only " + available + " in stock." : "This product is out of stock.");
            }

            Transaction tx = session.beginTransaction();
            try {
                cart.setQty(qty);
                tx.commit();
            } catch (RuntimeException e) {
                tx.rollback();
                throw e;
            }
            return reply(true, "Cart updated.");
        } catch (RuntimeException e) {
            e.printStackTrace();
            return reply(false, "Couldn't update your cart. Please try again.");
        }
    }

    public String removeItem(String cartIdParam, HttpServletRequest request) {
        Integer cartId = parsePositiveInt(cartIdParam);
        if (cartId == null) {
            return reply(false, "Invalid cart item.");
        }

        User user = currentUser(request);
        try (Session session = HibernateUtil.getSessionFactory().openSession()) {
            Cart cart = findOwnCartRow(session, cartId, user);
            if (cart == null) {
                // Already gone (e.g. removed on another device): the result the user wanted.
                return reply(true, "Removed from cart.");
            }

            Transaction tx = session.beginTransaction();
            try {
                session.remove(cart);
                tx.commit();
            } catch (RuntimeException e) {
                tx.rollback();
                throw e;
            }
            return reply(true, "Removed from cart.");
        } catch (RuntimeException e) {
            e.printStackTrace();
            return reply(false, "Couldn't remove the item. Please try again.");
        }
    }

    /** The cart row with this id, only if it belongs to the user. */
    private Cart findOwnCartRow(Session session, int cartId, User user) {
        return session.createQuery(
                        "SELECT c FROM Cart c JOIN FETCH c.stock WHERE c.id = :cartId AND c.user.id = :userId", Cart.class)
                .setParameter("cartId", cartId)
                .setParameter("userId", user.getId())
                .uniqueResult();
    }

    private User currentUser(HttpServletRequest request) {
        return (User) request.getSession().getAttribute("user");
    }

    /** A whole number from 1 to 999,999, or null when the text is anything else. */
    private Integer parsePositiveInt(String value) {
        if (value == null || !value.matches("^\\d{1," + MAX_DIGITS + "}$")) {
            return null;
        }
        int number = Integer.parseInt(value);
        return number > 0 ? number : null;
    }

    private String reply(boolean status, String message) {
        JsonObject response = new JsonObject();
        response.addProperty("status", status);
        response.addProperty("message", message);
        return AppUtil.GSON.toJson(response);
    }
}
