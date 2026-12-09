package com.crowdfunding.common;

public final class MaterialsUtils {

    private MaterialsUtils() {
    }

    public static String firstImage(String materialsUrl) {
        if (materialsUrl == null) {
            return null;
        }
        for (String line : materialsUrl.split("\\R")) {
            String trimmed = line.trim();
            if (trimmed.startsWith("IMG|")) {
                return trimmed.substring(4).trim();
            }
        }
        return null;
    }
}
