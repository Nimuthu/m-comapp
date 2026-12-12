package com.hercey.controller.api;

import com.hercey.Annotation.IsUser;
import com.hercey.service.OrderService;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.ws.rs.GET;
import jakarta.ws.rs.PUT;
import jakarta.ws.rs.Path;
import jakarta.ws.rs.PathParam;
import jakarta.ws.rs.Produces;
import jakarta.ws.rs.core.Context;
import jakarta.ws.rs.core.MediaType;
import jakarta.ws.rs.core.Response;

/**
 * The signed-in user's orders: list them, open one, and cancel one that hasn't been packed yet.
 * Orders are created by POST /checkout/place-order.
 */
@Path("/orders")
@IsUser
public class OrderController {
    private final OrderService orderService = new OrderService();

    @GET
    @Produces(MediaType.APPLICATION_JSON)
    public Response listOrders(@Context HttpServletRequest request) {
        return Response.ok(orderService.listOrders(request)).build();
    }

    @GET
    @Path("/{orderId}")
    @Produces(MediaType.APPLICATION_JSON)
    public Response getOrder(@PathParam("orderId") String orderId, @Context HttpServletRequest request) {
        return Response.ok(orderService.getOrder(orderId, request)).build();
    }

    @PUT
    @Path("/{orderId}/cancel")
    @Produces(MediaType.APPLICATION_JSON)
    public Response cancelOrder(@PathParam("orderId") String orderId, @Context HttpServletRequest request) {
        return Response.ok(orderService.cancelOrder(orderId, request)).build();
    }
}
