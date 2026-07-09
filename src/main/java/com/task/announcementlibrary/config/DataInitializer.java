package com.task.announcementlibrary.config;

import com.task.announcementlibrary.entity.Announcement;
import com.task.announcementlibrary.entity.News;
import com.task.announcementlibrary.entity.User;
import com.task.announcementlibrary.repository.AnnouncementRepository;
import com.task.announcementlibrary.repository.NewsRepository;
import com.task.announcementlibrary.repository.UserRepository;
import com.task.announcementlibrary.util.Slugify;
import org.springframework.boot.CommandLineRunner;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.core.annotation.Order;
import org.springframework.security.crypto.password.PasswordEncoder;

import java.time.LocalDate;
import java.util.HashMap;
import java.util.Map;

@Configuration
public class DataInitializer {

    @Bean
    CommandLineRunner seedUsers(UserRepository userRepository, PasswordEncoder passwordEncoder) {
        return args -> {
            createIfMissing(userRepository, passwordEncoder, "admin@dernek.com", "admin123", "ADMIN");
            createIfMissing(userRepository, passwordEncoder, "user@dernek.com", "user123", "USER");
            createIfMissing(userRepository, passwordEncoder, "editor@dernek.com", "editor123", "ADMIN");
        };
    }

    /**
     * Seeds a coherent set of realistic news and announcements so the dashboard,
     * gallery and reels feed are populated on a fresh database. Every item carries
     * a real place, a locally-hosted cover image, and (for many) a locally-hosted
     * cover video — all downloaded into the {@code uploads/} directory and served
     * from {@code /uploads/<name>}. Upserts by title, so it is idempotent and only
     * ever touches these specific world items, never the user's own content.
     */
    @Bean
    @Order(2)
    CommandLineRunner seedWorldContent(NewsRepository newsRepository,
                                       AnnouncementRepository announcementRepository) {
        return args -> {
            newsRepository.findAll().forEach(n -> newsByTitle.put(n.getTitle(), n));
            announcementRepository.findAll().forEach(a -> annByTitle.put(a.getTitle(), a));

            LocalDate today = LocalDate.now();

            // ---------------- NEWS ----------------
            news(newsRepository, "Tokyo unveils city-wide climate resilience plan",
                    "Tokyo's metropolitan government announced a decade-long program to flood-proof low-lying "
                            + "wards and expand urban green corridors across the capital.",
                    "https://www.japantimes.co.jp", "Tokyo, Japan", IMG_TOKYO, VID_CITY, today.plusMonths(6));

            news(newsRepository, "European Space Agency confirms next lunar cargo mission",
                    "ESA set a launch window for its next resupply mission, carrying research payloads from "
                            + "twelve member states to the lunar gateway.",
                    "https://www.esa.int", "Paris, France", IMG_SPACE, null, today.plusMonths(4));

            news(newsRepository, "Kenya opens largest wind farm in East Africa",
                    "The Turkana corridor project adds 310 MW to the national grid, moving the country closer "
                            + "to fully renewable electricity generation.",
                    "https://www.reuters.com/business/energy", "Turkana, Kenya", IMG_WIND, VID_WIND, today.plusMonths(3));

            news(newsRepository, "Brazil expands Amazon reforestation partnership",
                    "A new coalition of NGOs and local communities pledged to restore one million hectares of "
                            + "degraded rainforest over the next five years.",
                    "https://www.bbc.com/news/world-latin-america", "Amazonas, Brazil", IMG_FOREST, VID_NATURE, today.plusMonths(8));

            news(newsRepository, "Canada launches national digital identity framework",
                    "Federal and provincial governments agreed on a shared standard for secure, privacy-preserving "
                            + "digital IDs accepted across all public services.",
                    "https://www.cbc.ca/news", "Ottawa, Canada", IMG_DIGITAL, null, today.plusMonths(5));

            news(newsRepository, "Pacific islands launch shared ocean-monitoring network",
                    "Fourteen island nations switched on a joint sensor network tracking sea temperature, acidity "
                            + "and storm surge to protect vulnerable coastal communities.",
                    "https://www.spc.int", "Suva, Fiji", IMG_OCEANS, VID_OCEAN, today.plusMonths(7));

            news(newsRepository, "Atacama observatory captures deepest sky survey yet",
                    "Astronomers released the most detailed wide-field survey of the southern sky to date, mapping "
                            + "millions of previously uncatalogued galaxies.",
                    "https://www.eso.org", "Atacama, Chile", IMG_STARS, null, today.plusMonths(5));

            news(newsRepository, "Alpine railway completes cross-border high-speed link",
                    "A new high-speed line cut travel time between two alpine capitals in half, connecting regional "
                            + "hubs with hourly low-emission service.",
                    "https://www.railjournal.com", "Innsbruck, Austria", IMG_TRAIL, VID_AERIAL, today.plusMonths(9));

            // ---------------- ANNOUNCEMENTS ----------------
            announcement(announcementRepository, "Global Volunteer Summit — registrations open",
                    "Registration is now open for the annual Global Volunteer Summit. Delegates from over 80 "
                            + "countries will share community-led initiatives and grassroots programs.",
                    "Geneva, Switzerland", IMG_SUMMIT, null, "https://www.un.org/en/observances/volunteer-day", today.plusMonths(2));

            announcement(announcementRepository, "World Health Network: winter preparedness advisory",
                    "Member organizations are advised to review their winter response protocols. Updated guidance "
                            + "on shelters and mobile clinics is available in the resource portal.",
                    "Geneva, Switzerland", IMG_HEALTH, null, "https://www.who.int/emergencies", today.plusMonths(1));

            announcement(announcementRepository, "International scholarship fund now accepting applications",
                    "The cross-border education fund is accepting applications from students in underserved regions. "
                            + "Grants cover tuition, housing, and mentorship for the full academic year.",
                    "Global", IMG_SCHOLARSHIP, null, "https://www.scholarships.com", today.plusMonths(3));

            announcement(announcementRepository, "Clean Oceans coalition: beach cleanup weekend",
                    "Join chapters in 40 coastal cities for a coordinated cleanup weekend. Equipment and safety "
                            + "briefings are provided on-site — bring friends and family.",
                    "Lisbon, Portugal", IMG_OCEANS, VID_OCEAN, "https://www.cleanoceans.org", today.plusWeeks(3));

            announcement(announcementRepository, "Annual General Assembly — save the date",
                    "The association's Annual General Assembly will be held next quarter. Agenda, voting procedures, "
                            + "and delegate travel details will be published soon.",
                    "New York, USA", IMG_ASSEMBLY, null, "https://www.un.org/en/ga", today.plusMonths(4));

            announcement(announcementRepository, "Cross-border startup accelerator opens applications",
                    "A twelve-week accelerator for early-stage founders across three continents is now taking "
                            + "applications, offering mentorship, funding, and a global demo day.",
                    "Berlin, Germany", IMG_STARTUP, null, "https://www.techstars.com", today.plusMonths(2));

            announcement(announcementRepository, "Community festival lights up the old town",
                    "Three days of music, food, and street art return to the historic quarter. Local artisans and "
                            + "performers from a dozen countries take part.",
                    "Porto, Portugal", IMG_FESTIVAL, VID_CITY, "https://www.eventbrite.com", today.plusWeeks(5));

            announcement(announcementRepository, "Free coding bootcamp for young women",
                    "A fully funded coding bootcamp is opening enrollment, with laptops, mentoring, and job "
                            + "placement support included for every participant.",
                    "London, UK", IMG_STARTUP, null, "https://codefirstgirls.com", today.plusMonths(1));

            announcement(announcementRepository, "Coastal cleanup breaks participation record",
                    "Volunteers removed twelve tonnes of debris across sixty beaches in a single weekend — the "
                            + "largest turnout the coalition has ever recorded.",
                    "Bali, Indonesia", IMG_OCEANS, null, "https://4ocean.com", today.plusMonths(2));

            announcement(announcementRepository, "Mountain trail restoration weekend",
                    "Join rangers and volunteers to restore eroded highland trails. Tools, gloves, and a warm lunch "
                            + "are provided — all experience levels welcome.",
                    "Lake District, UK", IMG_TRAIL, VID_AERIAL, "https://www.nationaltrust.org.uk", today.plusWeeks(6));

            announcement(announcementRepository, "City marathon route revealed",
                    "The route for this year's international marathon has been published, winding past the riverfront "
                            + "and finishing in the central square.",
                    "Berlin, Germany", IMG_MARATHON, null, "https://worldathletics.org", today.plusMonths(3));

            announcement(announcementRepository, "Stargazing night at the observatory",
                    "The observatory opens its doors for a public stargazing evening, with guided telescope sessions "
                            + "and talks from visiting astronomers.",
                    "La Palma, Spain", IMG_STARS, null, "https://www.esa.int", today.plusMonths(1));

            announcement(announcementRepository, "Renewable energy fair returns this spring",
                    "Innovators showcase the latest in solar, wind, and storage technology. Free entry, workshops, "
                            + "and career sessions for students and professionals.",
                    "Abu Dhabi, UAE", IMG_ENERGY, VID_WIND, "https://www.irena.org", today.plusMonths(3));

            announcement(announcementRepository, "Global town hall on digital rights",
                    "Advocates and citizens gather for an open discussion on privacy, access, and the future of the "
                            + "open internet. Join in person or online.",
                    "Online / Global", IMG_DIGITAL, null, "https://www.accessnow.org", today.plusMonths(2));
        };
    }

    /** Existing rows keyed by title, so seeding can upsert its own world items. */
    private final Map<String, News> newsByTitle = new HashMap<>();
    private final Map<String, Announcement> annByTitle = new HashMap<>();

    // Locally-hosted cover images, downloaded into uploads/ and served from /uploads/<name>.
    private static final String IMG_TOKYO = "seed-tokyo.jpg";
    private static final String IMG_SPACE = "seed-space.jpg";
    private static final String IMG_WIND = "seed-wind.jpg";
    private static final String IMG_FOREST = "seed-forest.jpg";
    private static final String IMG_DIGITAL = "seed-digital.jpg";
    private static final String IMG_OCEANS = "seed-oceans.jpg";
    private static final String IMG_STARS = "seed-stars.jpg";
    private static final String IMG_TRAIL = "seed-trail.jpg";
    private static final String IMG_SUMMIT = "seed-summit.jpg";
    private static final String IMG_HEALTH = "seed-health.jpg";
    private static final String IMG_SCHOLARSHIP = "seed-scholarship.jpg";
    private static final String IMG_ASSEMBLY = "seed-assembly.jpg";
    private static final String IMG_STARTUP = "seed-startup.jpg";
    private static final String IMG_FESTIVAL = "seed-festival.jpg";
    private static final String IMG_MARATHON = "seed-marathon.jpg";
    private static final String IMG_ENERGY = "seed-energy.jpg";

    // Locally-hosted cover videos (downloaded into uploads/). Looped in the reels
    // feed with the matching image as the poster/fallback frame.
    private static final String VID_CITY = "seed-city.mp4";
    private static final String VID_NATURE = "seed-nature.mp4";
    private static final String VID_AERIAL = "seed-aerial.mp4";
    private static final String VID_OCEAN = "seed-ocean.mp4";
    private static final String VID_WIND = "seed-wind.mp4";

    private void news(NewsRepository repository, String title, String content, String link,
                      String location, String image, String video, LocalDate validUntil) {
        News item = newsByTitle.getOrDefault(title, new News());
        item.setTitle(title);
        item.setSlug(Slugify.slugify(title));
        item.setContent(content);
        item.setLink(link);
        item.setLocation(location);
        item.setImage(image);
        item.setVideo(video);
        item.setValidUntil(validUntil);
        repository.save(item);
    }

    private void announcement(AnnouncementRepository repository, String title, String content,
                              String location, String image, String video, String link, LocalDate validUntil) {
        Announcement item = annByTitle.getOrDefault(title, new Announcement());
        item.setTitle(title);
        item.setSlug(Slugify.slugify(title));
        item.setContent(content);
        item.setLocation(location);
        item.setImage(image);
        item.setVideo(video);
        item.setLink(link);
        item.setValidUntil(validUntil);
        repository.save(item);
    }

    private void createIfMissing(UserRepository repository,
                                 PasswordEncoder encoder,
                                 String email,
                                 String rawPassword,
                                 String role) {
        if (repository.findByEmail(email).isEmpty()) {
            User user = new User();
            user.setEmail(email);
            user.setPassword(encoder.encode(rawPassword));
            user.setRole(role);
            repository.save(user);
        }
    }
}
