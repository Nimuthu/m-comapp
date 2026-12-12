package com.hercey.controller.api;

import com.google.gson.JsonParseException;
import com.hercey.Annotation.IsUser;
import com.hercey.dto.AddressRequestDTO;
import com.hercey.dto.UserDTO;
import com.hercey.service.ProfileService;
import com.hercey.util.AppUtil;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.ws.rs.Consumes;
import jakarta.ws.rs.DELETE;
import jakarta.ws.rs.GET;
import jakarta.ws.rs.POST;
import jakarta.ws.rs.PUT;
import jakarta.ws.rs.Path;
import jakarta.ws.rs.PathParam;
import jakarta.ws.rs.Produces;
import jakarta.ws.rs.core.Context;
import jakarta.ws.rs.core.MediaType;
import jakarta.ws.rs.core.Response;

/**
 * The signed-in user's profile (name, mobile, password) and address book:
 * create, read, update and delete addresses, and choose the primary one.
 */
@Path("/profiles")
@IsUser
@Produces(MediaType.APPLICATION_JSON)
public class ProfileController {
    private final ProfileService profileService = new ProfileService();

    @PUT
    @Path("/update-profile")
    @Consumes(MediaType.APPLICATION_JSON)
    public Response updateProfile(String jsonData, @Context HttpServletRequest request) {
        return Response.ok(profileService.updateProfile(parse(jsonData, UserDTO.class), request)).build();
    }

    @PUT
    @Path("/update-password")
    @Consumes(MediaType.APPLICATION_JSON)
    public Response updatePassword(String jsonData, @Context HttpServletRequest request) {
        return Response.ok(profileService.updatePassword(parse(jsonData, UserDTO.class), request)).build();
    }

    @GET
    @Path("/addresses")
    public Response listAddresses(@Context HttpServletRequest request) {
        return Response.ok(profileService.listAddresses(request)).build();
    }

    @POST
    @Path("/addresses")
    @Consumes(MediaType.APPLICATION_JSON)
    public Response addAddress(String jsonData, @Context HttpServletRequest request) {
        return Response.ok(profileService.addAddress(parse(jsonData, AddressRequestDTO.class), request)).build();
    }

    @PUT
    @Path("/addresses/{addressId}")
    @Consumes(MediaType.APPLICATION_JSON)
    public Response updateAddress(@PathParam("addressId") String addressId, String jsonData,
                                  @Context HttpServletRequest request) {
        return Response.ok(profileService.updateAddress(addressId, parse(jsonData, AddressRequestDTO.class), request)).build();
    }

    @PUT
    @Path("/addresses/{addressId}/primary")
    public Response setPrimaryAddress(@PathParam("addressId") String addressId, @Context HttpServletRequest request) {
        return Response.ok(profileService.setPrimaryAddress(addressId, request)).build();
    }

    @DELETE
    @Path("/addresses/{addressId}")
    public Response deleteAddress(@PathParam("addressId") String addressId, @Context HttpServletRequest request) {
        return Response.ok(profileService.deleteAddress(addressId, request)).build();
    }

    // An unreadable body becomes null, and the service answers "Missing ... details."
    private static <T> T parse(String json, Class<T> type) {
        try {
            return AppUtil.GSON.fromJson(json, type);
        } catch (JsonParseException e) {
            return null;
        }
    }
}
