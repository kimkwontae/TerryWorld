package com.terri.amusement;

/** Main-thread policy. All times are monotonic elapsed milliseconds. */
final class BannerWindow {
    static final long LOAD_LIMIT_MS = 2_000;
    private static final long INTERVAL_MS = 180_000;
    private long nextAllowedAt;
    private long deadline;
    private long idleSequence;

    boolean begin(long now, long sequence) {
        if (sequence < 0 || now < nextAllowedAt) return false;
        idleSequence = sequence;
        deadline = now + LOAD_LIMIT_MS;
        return true;
    }

    boolean canDisplay(long now, long sequence) {
        return now < deadline && now >= nextAllowedAt && sequence == idleSequence;
    }

    void displayed(long now) {
        nextAllowedAt = now + INTERVAL_MS;
    }
}
