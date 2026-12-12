package com.hercey.controller.api;

import com.hercey.Annotation.IsUser;
import com.hercey.service.CartService;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.ws.rs.DELETE;
import jakarta.ws.rs.GET;
import jakarta.ws.rs.POST;
import jakarta.ws.rs.PUT;
import jakarta.ws.rs.Path;
import jakarta.ws.rs.Produces;
import jakarta.ws.rs.QueryParam;
import jakarta.ws.rs.core.Context;
import jakarta.ws.rs.core.MediaType;
import jakarta.ws.rs.core.Response;

/**
 * The signed-in user's shopping cart: create (add), read (load), update (quantity) and delete (remove).
 */
@Path("/user-carts")
@IsUser
public class CartController {
    private final CartService cartService = new CartService();

    @POST
    @Path("/cart")
    @Produces(MediaType.APPLICATION_JSON)
    public Response addToCart(
            @QueryParam("productId") String productId,
            @QueryParam("qty") String qty,
            @Context HttpServletRequest request) {
        return Response.ok(cartService.addToCart(productId, qty, request)).build();
    }

    @GET
    @Path("/load-cart")
    @Produces(MediaType.APPLICATION_JSON)
    public Response loadCartItems(@Context HttpServletRequest request) {
        return Response.ok(cartService.loadCart(request)).build();
    }

    @PUT
    @Path("/update-qty")
    @Produces(MediaType.APPLICATION_JSON)
    public Response updateCartItemQty(
            @QueryParam("cartItemId") String cartItemId,
            @QueryParam("qty") String qty,
            @Context HttpServletRequest request) {
        return Response.ok(cartService.updateQuantity(cartItemId, qty, request)).build();
    }

    @DELETE
    @Path("/remove")
    @Produces(MediaType.APPLICATION_JSON)
    public Response removeCartItem(@QueryParam("cartItemId") String cartItemId, @Context HttpServletRequest request) {
        return Response.ok(cartService.removeItem(cartItemId, request)).build();
    }
}
