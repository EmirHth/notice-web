package com.task.announcementlibrary.util;

import java.text.Normalizer;
import java.util.Locale;

/**
 * Turns arbitrary human text (titles, file names) into a clean, URL-safe slug.
 *
 * <p>Turkish characters are folded to their closest ASCII equivalent BEFORE the
 * generic Unicode diacritic strip, because {@code İ}, {@code ı}, {@code ş},
 * {@code ğ} do not decompose the way accented Latin letters do. The result is
 * lower-case, hyphen-separated, ASCII-only, and never starts or ends with a
 * hyphen — safe to use directly in a path segment or a stored file name.
 */
public final class Slugify {

    private static final int MAX_LENGTH = 80;

    private Slugify() {
    }

    public static String slugify(String input) {
        if (input == null || input.isBlank()) {
            return "";
        }
        String folded = foldTurkish(input);
        // Strip remaining accents (é -> e, ñ -> n, ...).
        String normalized = Normalizer.normalize(folded, Normalizer.Form.NFD)
                .replaceAll("\\p{M}+", "");
        String slug = normalized
                .toLowerCase(Locale.ENGLISH)
                .replaceAll("[^a-z0-9]+", "-")   // any run of non-alphanumerics -> single hyphen
                .replaceAll("^-+|-+$", "");      // trim leading/trailing hyphens
        if (slug.length() > MAX_LENGTH) {
            slug = slug.substring(0, MAX_LENGTH).replaceAll("-+$", "");
        }
        return slug;
    }

    private static String foldTurkish(String input) {
        return input
                .replace('İ', 'I').replace('ı', 'i')
                .replace('Ş', 'S').replace('ş', 's')
                .replace('Ğ', 'G').replace('ğ', 'g')
                .replace('Ç', 'C').replace('ç', 'c')
                .replace('Ö', 'O').replace('ö', 'o')
                .replace('Ü', 'U').replace('ü', 'u');
    }
}
