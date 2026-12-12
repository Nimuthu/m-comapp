package com.hercey.dto;

/**
 * Body of POST /checkout/place-order (cash on delivery).
 *
 * Either addressId (one of the user's saved addresses) or a new address
 * (lineOne, lineTwo, cityId, postalCode), which is saved as the user's primary address.
 */
public class PlaceOrderRequestDTO extends AddressRequestDTO {
    private Integer addressId;

    public Integer getAddressId() {
        return addressId;
    }

    public void setAddressId(Integer addressId) {
        this.addressId = addressId;
    }
}
