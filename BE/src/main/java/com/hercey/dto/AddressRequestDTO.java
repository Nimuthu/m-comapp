package com.hercey.dto;

import java.io.Serializable;

/**
 * An address typed in the app: body of POST / PUT /profiles/addresses, and the "new address"
 * part of POST /checkout/place-order.
 */
public class AddressRequestDTO implements Serializable {
    private String lineOne;
    private String lineTwo;
    private Integer cityId;
    private String postalCode;
    private Boolean primary; // address book only: make this the default delivery address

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

    public Boolean getPrimary() {
        return primary;
    }

    public void setPrimary(Boolean primary) {
        this.primary = primary;
    }
}
