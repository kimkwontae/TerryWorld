package com.terri.amusement;

import org.junit.Test;
import static org.junit.Assert.*;

public class BannerWindowTest {
    @Test public void loadingDoesNotCountAsAnImpression() {
        BannerWindow window = new BannerWindow();
        assertTrue(window.begin(100, 1));
        assertTrue(window.canDisplay(2099, 1));
        assertFalse(window.canDisplay(2100, 1));
        assertTrue(window.begin(3000, 2));
        window.displayed(3500);
        assertFalse(window.canDisplay(3501, 2));
        assertFalse(window.begin(183499, 3));
        assertTrue(window.begin(183500, 3));
    }

    @Test public void touchingOrTappingDuringLoadCancelsTheOpportunity() {
        BannerWindow window = new BannerWindow();
        assertFalse(window.begin(10, -1));
        assertTrue(window.begin(20, 1));
        assertFalse(window.canDisplay(25, -1));
        assertFalse(window.canDisplay(30, 2));
    }
}
