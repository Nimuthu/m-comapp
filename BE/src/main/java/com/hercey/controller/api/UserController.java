package com.hercey.controller.api;

import com.hercey.Annotation.IsUser;
import com.hercey.dto.UserDTO;
import com.hercey.service.UserService;
import com.hercey.util.AppUtil;
import com.google.gson.JsonParseException;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.ws.rs.*;
import jakarta.ws.rs.core.Context;
import jakarta.ws.rs.core.MediaType;
import jakarta.ws.rs.core.Response;

/**
 * Account endpoints. Base path: /api/users
 *
 *   POST /users                      register              {firstName, lastName, email, mobile, password, confirmPassword}
 *   POST /users/verify_account       verify email          {email, verificationCode}
 *   POST /users/resend-verification  new verification code {email}
 *   POST /users/login                login                 {email, password, rememberMe}  -> token
 *   POST /users/logout               logout (token)        Authorization: Bearer <token>
 *   GET  /users/me                   current user (token)  Authorization: Bearer <token>
 *   POST /users/forgot-password      email a reset code    {email}
 *   POST /users/verify-reset-code    check a reset code    {email, verificationCode}
 *   POST /users/reset-password       set a new password    {email, verificationCode, password, confirmPassword}
 */
@Path("/users")
@Produces(MediaType.APPLICATION_JSON)
public class UserController {

    private final UserService userService = new UserService();

    @POST
    @Consumes(MediaType.APPLICATION_JSON)
    public Response createNewAccount(String jsonData) {
        UserDTO userDTO = parse(jsonData);
        if (userDTO == null) return badJson();
        return Response.ok(userService.addNewUser(userDTO)).build();
    }

    @POST
    @Path("/verify_account")
    @Consumes(MediaType.APPLICATION_JSON)
    public Response verifyUserAccount(String jsonData) {
        UserDTO userDTO = parse(jsonData);
        if (userDTO == null) return badJson();
        return Response.ok(userService.verifyUserAccount(userDTO)).build();
    }

    @POST
    @Path("/resend-verification")
    @Consumes(MediaType.APPLICATION_JSON)
    public Response resendVerification(String jsonData) {
        UserDTO userDTO = parse(jsonData);
        if (userDTO == null) return badJson();
        return Response.ok(userService.resendVerificationCode(userDTO)).build();
    }

    @POST
    @Path("/login")
    @Consumes(MediaType.APPLICATION_JSON)
    public Response login(String jsonData) {
        UserDTO userDTO = parse(jsonData);
        if (userDTO == null) return badJson();
        return Response.ok(userService.userLogin(userDTO)).build();
    }

    @POST
    @IsUser
    @Path("/logout")
    public Response logout(@Context HttpServletRequest request) {
        return Response.ok(userService.logout(request)).build();
    }

    @GET
    @IsUser
    @Path("/me")
    public Response currentUser(@Context HttpServletRequest request) {
        return Response.ok(userService.currentUser(request)).build();
    }

    @POST
    @Path("/forgot-password")
    @Consumes(MediaType.APPLICATION_JSON)
    public Response forgotPassword(String jsonData) {
        UserDTO userDTO = parse(jsonData);
        if (userDTO == null) return badJson();
        return Response.ok(userService.forgotPassword(userDTO)).build();
    }

    @POST
    @Path("/verify-reset-code")
    @Consumes(MediaType.APPLICATION_JSON)
    public Response verifyResetCode(String jsonData) {
        UserDTO userDTO = parse(jsonData);
        if (userDTO == null) return badJson();
        return Response.ok(userService.verifyResetCode(userDTO)).build();
    }

    @POST
    @Path("/reset-password")
    @Consumes(MediaType.APPLICATION_JSON)
    public Response resetPassword(String jsonData) {
        UserDTO userDTO = parse(jsonData);
        if (userDTO == null) return badJson();
        return Response.ok(userService.resetPassword(userDTO)).build();
    }

    private static UserDTO parse(String jsonData) {
        try {
            return jsonData == null || jsonData.isBlank() ? null : AppUtil.GSON.fromJson(jsonData, UserDTO.class);
        } catch (JsonParseException e) {
            return null;
        }
    }

    private static Response badJson() {
        return Response.status(Response.Status.BAD_REQUEST)
                .entity("{\"status\":false,\"message\":\"Request body must be valid JSON\"}")
                .build();
    }
}
