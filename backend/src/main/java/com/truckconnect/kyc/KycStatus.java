package com.truckconnect.kyc;

import com.truckconnect.common.ApiException;

public enum KycStatus {
    NOT_SUBMITTED("Not Submitted"), PENDING("Pending"), VERIFIED("Verified"),
    REJECTED("Rejected"), RESUBMISSION_REQUIRED("Resubmission Required");

    private final String label;
    KycStatus(String label) { this.label = label; }
    public String label() { return label; }

    public static KycStatus fromLabel(String label) {
        for (KycStatus s : values()) if (s.label.equalsIgnoreCase(label)) return s;
        throw ApiException.badRequest("Unknown KYC status: " + label);
    }
}
