package com.hercey.controller.api;

import com.google.gson.JsonParseException;
import com.hercey.Annotation.IsUser;
import com.hercey.dto.CheckoutRequestDTO;
import com.hercey.dto.PlaceOrderRequestDTO;
import com.hercey.service.CheckoutService;
import com.hercey.util.AppUtil;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.ws.rs.*;
import jakarta.ws.rs.core.Context;
import jakarta.ws.rs.core.MediaType;
import jakarta.ws.rs.core.Response;

@Path("/checkout")
@IsUser
public class CheckoutController {
    private final CheckoutService checkoutService = new CheckoutService();

    /** Subtotal, delivery fee and total of the cart; the fee needs the delivery city. */
    @GET
    @Path("/summary")
    @Produces(MediaType.APPLICATION_JSON)
    public Response summary(@QueryParam("cityId") String cityId, @Context HttpServletRequest request) {
        return Response.ok(checkoutService.getSummary(cityId, request)).build();
    }

    /** Places a cash-on-delivery order from the cart (used by the mobile app). */
    @POST
    @Path("/place-order")
    @Consumes(MediaType.APPLICATION_JSON)
    @Produces(MediaType.APPLICATION_JSON)
    public Response placeOrder(String jsonData, @Context HttpServletRequest request) {
        PlaceOrderRequestDTO details;
        try {
            details = AppUtil.GSON.fromJson(jsonData, PlaceOrderRequestDTO.class);
        } catch (JsonParseException e) {
            details = null; // unreadable body: the service answers "Missing delivery details."
        }
        return Response.ok(checkoutService.placeCashOnDeliveryOrder(details, request)).build();
    }

    /** PayHere card checkout of the Hercey web store (not used by the mobile app). */
    @POST
    @Path("/checkout-process")
    @Consumes(MediaType.APPLICATION_JSON)
    @Produces(MediaType.APPLICATION_JSON)
    public Response processCheckout(String jsonData, @Context HttpServletRequest request) {
        CheckoutRequestDTO checkoutDTO = AppUtil.GSON.fromJson(jsonData, CheckoutRequestDTO.class);
        String responseJson = checkoutService.processCheckout(checkoutDTO, request);
        return Response.ok().entity(responseJson).build();
    }
}
