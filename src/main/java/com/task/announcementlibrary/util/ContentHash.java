package com.task.announcementlibrary.util;

import java.security.MessageDigest;
import java.security.NoSuchAlgorithmException;

/**
 * Computes a stable, collision-resistant fingerprint of binary content, used to
 * give uploaded files a content-addressed name so that re-uploading the exact
 * same bytes resolves to the exact same file (natural de-duplication).
 *
 * <p><b>Why SHA-256.</b> For content addressing a collision means silently
 * serving the wrong file, so a <i>cryptographic</i> hash is required — this
 * rules out fast non-cryptographic hashes such as xxHash. Among cryptographic
 * options BLAKE3 is measurably faster, but only via a native/JNI dependency;
 * SHA-256 is built into the JDK ({@link MessageDigest}), is hardware-accelerated
 * on modern CPUs (Intel SHA extensions / ARMv8 crypto), and is more than fast
 * enough for the ≤5&nbsp;MB images this app accepts. It is the same primitive Git
 * is migrating its object store to. Zero dependencies, collision-safe.
 */
public final class ContentHash {

    private ContentHash() {
    }

    /** Full lower-case hex SHA-256 digest of the given bytes (64 chars). */
    public static String sha256Hex(byte[] bytes) {
        try {
            MessageDigest digest = MessageDigest.getInstance("SHA-256");
            byte[] hash = digest.digest(bytes);
            StringBuilder hex = new StringBuilder(hash.length * 2);
            for (byte b : hash) {
                hex.append(Character.forDigit((b >> 4) & 0xF, 16));
                hex.append(Character.forDigit(b & 0xF, 16));
            }
            return hex.toString();
        } catch (NoSuchAlgorithmException e) {
            // SHA-256 is mandated by every JVM; this cannot happen at runtime.
            throw new IllegalStateException("SHA-256 is not available on this JVM.", e);
        }
    }

    /**
     * A short, still-unique-in-practice prefix of the digest ({@code length} hex
     * chars). Twelve hex chars = 48 bits: for the handful of images a community
     * site stores, the collision probability is negligible while keeping file
     * names short and readable.
     */
    public static String shortHash(byte[] bytes, int length) {
        return sha256Hex(bytes).substring(0, Math.max(1, Math.min(length, 64)));
    }
}
