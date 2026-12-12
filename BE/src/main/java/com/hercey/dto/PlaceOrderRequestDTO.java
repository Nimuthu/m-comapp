package com.hercey.dto;

import java.io.Serializable;

/**
 * Body of POST /checkout/place-order (cash on delivery).
 *
 * Either addressId (one of the user's saved addresses) or a new address
 * (lineOne, lineTwo, cityId, postalCode), which is saved as the user's primary address.
 */
public class PlaceOrderRequestDTO implements Serializable {
    private Integer addressId;
    private String lineOne;
    private String lineTwo;
    private Integer cityId;
    private String postalCode;

    public Integer getAddressId() {
        return addressId;
    }

    public void setAddressId(Integer addressId) {
        this.addressId = addressId;
    }

    public String getLineOne() {
        return lineOne;
    }

    public void setLineOne(String lineOne) {
        this.lineOne = lineOne;
    }

    public String getLineTwo() {
        return lineTwo;
    }

    public void setLineTwo(String lineTwo) {
        this.lineTwo = lineTwo;
    }

    public Integer getCityId() {
        return cityId;
    }

    public void setCityId(Integer cityId) {
        this.cityId = cityId;
    }

    public String getPostalCode() {
        return postalCode;
    }

    public void setPostalCode(String postalCode) {
        this.postalCode = postalCode;
    }
}
