package com.crowdfunding.common;

import static org.junit.jupiter.api.Assertions.assertEquals;

import java.math.BigDecimal;

import org.junit.jupiter.api.Test;

class ChineseAmountUtilsTest {

    @Test
    void convertsCommonAmounts() {
        assertEquals("壹万元整", ChineseAmountUtils.toChineseAmount(new BigDecimal("10000.00")));
        assertEquals("伍仟元整", ChineseAmountUtils.toChineseAmount(new BigDecimal("5000.00")));
        assertEquals("贰仟元整", ChineseAmountUtils.toChineseAmount(new BigDecimal("2000.00")));
        assertEquals("壹仟元整", ChineseAmountUtils.toChineseAmount(new BigDecimal("1000.00")));
        assertEquals("壹亿元整", ChineseAmountUtils.toChineseAmount(new BigDecimal("100000000.00")));
    }

    @Test
    void convertsJiaoAndFen() {
        assertEquals("壹万贰仟叁佰肆拾伍元陆角柒分",
                ChineseAmountUtils.toChineseAmount(new BigDecimal("12345.67")));
        assertEquals("零元伍角整", ChineseAmountUtils.toChineseAmount(new BigDecimal("0.50")));
        assertEquals("叁佰元零伍分", ChineseAmountUtils.toChineseAmount(new BigDecimal("300.05")));
    }
}
