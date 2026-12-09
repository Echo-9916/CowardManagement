package com.crowdfunding.common;

import java.math.BigDecimal;
import java.math.RoundingMode;

public final class ChineseAmountUtils {

    private static final String DIGITS = "零壹贰叁肆伍陆柒捌玖";
    private static final String[] UNITS = {"", "拾", "佰", "仟"};
    private static final String[] BIG = {"", "万", "亿", "万亿"};

    private ChineseAmountUtils() {
    }

    public static String toChineseAmount(BigDecimal value) {
        if (value == null) {
            return "";
        }
        BigDecimal normalized = value.setScale(2, RoundingMode.HALF_UP);
        if (normalized.signum() <= 0) {
            return "";
        }

        long yuan = normalized.longValue();
        int rest = normalized.subtract(BigDecimal.valueOf(yuan)).movePointRight(2).intValue();
        int jiao = rest / 10;
        int fen = rest % 10;

        String out;
        if (yuan > 0) {
            out = yuanText(yuan) + "元";
        } else {
            out = "零元";
        }

        if (jiao == 0 && fen == 0) {
            return out + "整";
        }
        if (fen == 0) {
            return out + DIGITS.charAt(jiao) + "角整";
        }
        if (jiao == 0) {
            return out + "零" + DIGITS.charAt(fen) + "分";
        }
        return out + DIGITS.charAt(jiao) + "角" + DIGITS.charAt(fen) + "分";
    }

    private static String yuanText(long yuan) {
        long[] groups = new long[4];
        int count = 0;
        long remaining = yuan;
        do {
            groups[count++] = remaining % 10000;
            remaining /= 10000;
        } while (remaining > 0);

        String out = "";
        for (int index = count - 1; index >= 0; index--) {
            long group = groups[index];
            int bigIndex = index;
            if (group == 0) {
                boolean hasLater = false;
                for (int later = index - 1; later >= 0; later--) {
                    if (groups[later] > 0) {
                        hasLater = true;
                        break;
                    }
                }
                if (!out.isEmpty() && hasLater && !out.endsWith("零")) {
                    out += "零";
                }
                continue;
            }

            String str = String.format("%04d", group);
            StringBuilder segment = new StringBuilder();
            boolean pendingZero = false;
            for (int i = 0; i < 4; i++) {
                int digit = str.charAt(i) - '0';
                int unitIndex = 3 - i;
                if (digit == 0) {
                    pendingZero = true;
                    continue;
                }
                if (pendingZero && segment.length() > 0) {
                    segment.append("零");
                }
                pendingZero = false;
                segment.append(DIGITS.charAt(digit)).append(UNITS[unitIndex]);
            }

            if (str.charAt(0) == '0' && !out.isEmpty() && !out.endsWith("零")) {
                out += "零";
            }
            out += segment + BIG[bigIndex];
        }
        return out;
    }
}
