import React, { useEffect, useState } from "react";

/**
 * Website-only impact content. This feed never queries the private Donor Desk
 * or handles donor records. Publishing is controlled independently.
 */
const FEED = "https://mamta-website-content-control.bharathairseva-in.workers.dev/api/public";
const HAIR_METRICS_FEED = "/api/hair-impact";
const PUBLIC_MEDIA_BASE = "https://mamta-website-content-control.bharathairseva-in.workers.dev";

function safeLink(value) {
  try {
    const url = new URL(value);
    return url.protocol === "https:" ? url.href : "";
  } catch {
    return "";
  }
}

function validContent(payload) {
  if (!payload || payload.ok !== true) return null;
  const drives = Array.isArray(payload.drives)
    ? payload.drives.slice(0, 12).filter((item) =>
        item && typeof item.title === "string" && typeof item.city === "string" &&
        /^\d{4}-\d{2}-\d{2}$/.test(String(item.date || ""))
      )
    : [];
  const photos = Array.isArray(payload.photos)
    ? payload.photos.slice(0, 24).filter((item) =>
        item && /^\/media\/[0-9a-f-]{36}\.(?:webp|jpg|png)$/.test(String(item.url || "")) &&
        typeof item.caption === "string"
      )
    : [];
  const announcements = Array.isArray(payload.announcements) ? payload.announcements.slice(0, 8).filter((x) => x && typeof x.title === "string" && typeof x.message === "string") : [];
  const promotions = Array.isArray(payload.promotions) ? payload.promotions.slice(0, 12).filter((x) => x && typeof x.title === "string" && /^\/media\/[0-9a-f-]{36}\.(?:webp|jpg|png)$/.test(String(x.url || ""))) : [];
  const wigsDonated = Number.isSafeInteger(payload.wigsDonated) && payload.wigsDonated >= 0 ? payload.wigsDonated : null;
  if (wigsDonated === null && !drives.length && !photos.length && !announcements.length && !promotions.length) return null;
  return { drives, photos, announcements, promotions, wigsDonated, updatedAt: payload.updatedAt || null };
}

const numberFormat = new Intl.NumberFormat("en-IN");
const dateFormat = new Intl.DateTimeFormat("en-IN", { day: "numeric", month: "short", year: "numeric", timeZone: "Asia/Kolkata" });

function usePublishedWebsiteUpdates() {
  const [content, setContent] = useState(null);
  const [metrics, setMetrics] = useState(null);
  useEffect(() => {
    let live = true;
    let running = false;
    const get = async () => {
      if (!live || running || document.visibilityState === "hidden") return;
      running = true;
      try {
        const response = await fetch(FEED, { cache: "no-store", headers: { Accept: "application/json" } });
        if (!response.ok) return;
        const next = validContent(await response.json());
        if (live && next) setContent(next);
      } catch {
        // Preserve the last confirmed public update during temporary outages.
      } finally {
        running = false;
      }
    };
    const interval = window.setInterval(get, 300000);
    document.addEventListener("visibilitychange", get);
    get();
    return () => {
      live = false;
      window.clearInterval(interval);
      document.removeEventListener("visibilitychange", get);
    };
  }, []);
  useEffect(() => {
    let active = true;
    let inFlight = false;
    let controller;
    const markUnavailable = () => {
      if (active) setMetrics(previous => previous ? { ...previous, live: false } : null);
    };
    const update = async () => {
      if (!active || inFlight || document.visibilityState === "hidden") return;
      inFlight = true;
      controller = new AbortController();
      const timeout = setTimeout(() => controller.abort(), 12000);
      try {
        const r = await fetch(HAIR_METRICS_FEED, { cache: "no-store", signal: controller.signal });
        if (!r.ok) throw new Error("Reporting service unavailable");
        const data = await r.json();
        if (data.ok !== true || !Number.isSafeInteger(data.total) ||
            !Number.isSafeInteger(data.completed) || !Number.isSafeInteger(data.pending) ||
            data.total < 0 || data.completed < 0 || data.pending < 0 ||
            data.total !== data.completed + data.pending) throw new Error("Invalid reporting totals");
        if (active) setMetrics({ registrations: data.total, live: true });
      } catch {
        // Retain the last confirmed figure, but never label a failed refresh as live.
        markUnavailable();
      } finally {
        clearTimeout(timeout);
        inFlight = false;
      }
    };
    update();
    const interval = setInterval(update, 120000);
    document.addEventListener("visibilitychange", update);
    return () => {
      active = false;
      controller?.abort();
      clearInterval(interval);
      document.removeEventListener("visibilitychange", update);
    };
  }, []);
  return { content, metrics };
}

function ImpactNumber({ amount, label }) {
  return <div className="mcct-public-stat"><strong>{Number.isSafeInteger(amount) && amount >= 0 ? numberFormat.format(amount) : "—"}</strong><span>{label}</span></div>;
}

export default function WebsiteUpdates() {
  const { content, metrics } = usePublishedWebsiteUpdates();
  const designPreview = typeof window !== "undefined" && new URLSearchParams(window.location.search).get("mcct_preview") === "1";
  if (!content && !metrics && !designPreview) return <section className="mcct-public-impact"><div className="mcct-public-impact-inner"><p role="status">Published impact figures are currently unavailable. They will appear when the reporting service responds.</p></div></section>;
  const published = content || { drives: [], photos: [] };
  const registrations = Number.isSafeInteger(metrics?.registrations) ? metrics.registrations : null;
  const registrationIsLive = registrations !== null && metrics?.live === true;
  const wigsDonated = Number.isSafeInteger(content?.wigsDonated) ? content.wigsDonated : null;
  const hasImpact = registrations !== null || wigsDonated !== null || designPreview;
  const indiaDateParts = new Intl.DateTimeFormat("en-GB", { year: "numeric", month: "2-digit", day: "2-digit", timeZone: "Asia/Kolkata" }).formatToParts(new Date());
  const indiaPart = (type) => indiaDateParts.find((part) => part.type === type)?.value || "";
  const indiaToday = `${indiaPart("year")}-${indiaPart("month")}-${indiaPart("day")}`;
  const upcoming = (published.drives || [])
    .filter((drive) => drive.date >= indiaToday)
    .sort((a,b) => a.date.localeCompare(b.date))
    .slice(0, 4);
  const recentCutoff = new Date(Date.now() - 31 * 86400000).toISOString().slice(0, 10);
  const recent = (published.drives || [])
    .filter((drive) => drive.date < indiaToday && drive.date >= recentCutoff)
    .sort((a,b) => b.date.localeCompare(a.date))
    .slice(0, 4);

  return (
    <section className="mcct-public-impact" aria-label="Mamta Care impact and updates">
      <div className="mcct-public-impact-inner">
        {designPreview && registrations === null && wigsDonated === null && (
          <p className="mcct-public-preview-note" role="note">Design preview · Connected donation figures are unavailable.</p>
        )}
        {hasImpact && (
          <div className="mcct-public-impact-card mcct-public-outcomes">
            <div className="mcct-public-impact-header">
              <div>
                <h2 id="mcct-public-impact-title">Every donation. A step towards hope.</h2>
              </div>
              <span className={"mcct-registration-status" + (registrationIsLive ? " is-live" : "")} role="status" title={registrationIsLive ? "Registration counter refreshed automatically every two minutes" : "Registration total is not currently live"}>
                <span className="mcct-registration-dot" aria-hidden="true"/>
                {registrationIsLive ? "LIVE" : registrations !== null ? "LAST REPORTED" : "REPORTED IMPACT"}
              </span>
            </div>
            <div className="mcct-public-impact-grid">
              {(registrations !== null || designPreview) && <ImpactNumber amount={registrations} label="Hair donation registrations" />}
              {(wigsDonated !== null || designPreview) && <ImpactNumber amount={wigsDonated} label="Wigs donated" />}
            </div>
            <p className="mcct-public-disclaimer">Registration totals refresh automatically every two minutes. Wigs donated are tracked separately.</p>
          </div>
        )}

        {!!(published.announcements || []).length && (
          <div className="mcct-public-announcements" aria-label="Latest Mamta Care announcements">
            {published.announcements.map((announcement) => (
              <article className="mcct-public-announcement" key={announcement.id}>
                <span className="mcct-public-overline">TRUST ANNOUNCEMENT</span>
                <h3>{announcement.title}</h3>
                <p>{announcement.message}</p>
                {safeLink(announcement.link) && <a href={safeLink(announcement.link)} target="_blank" rel="noopener noreferrer">Read more</a>}
              </article>
            ))}
          </div>
        )}

        {!!(published.promotions || []).length && (
          <div className="mcct-public-block">
            <div className="mcct-public-block-heading"><p className="mcct-public-overline">MAMTA CARE UPDATES</p><h2>Campaign posters &amp; highlights</h2></div>
            <div className="mcct-public-promotions">
              {published.promotions.map((promo) => <article className="mcct-public-promotion" key={promo.id}>
                <img src={PUBLIC_MEDIA_BASE + promo.url} alt={promo.title} loading="lazy" decoding="async" />
                <div><h3>{promo.title}</h3>{promo.caption && <p>{promo.caption}</p>}
                {safeLink(promo.link) && <a href={safeLink(promo.link)} target="_blank" rel="noopener noreferrer">Learn more</a>}</div>
              </article>)}
            </div>
          </div>
        )}

        {!!upcoming.length && (
          <div className="mcct-public-block">
            <div className="mcct-public-block-heading">
              <p className="mcct-public-overline">JOIN OUR NEXT DRIVE</p>
              <h2>Upcoming hair donation drives</h2>
            </div>
            <div className="mcct-public-drives">
              {upcoming.map((drive) => (
                <article key={drive.id} className="mcct-public-drive">
                  <div className="mcct-public-drive-date">{dateFormat.format(new Date(drive.date + "T12:00:00+05:30"))}</div>
                  <h3>{drive.title}</h3>
                  <p className="mcct-public-location">{drive.city}</p>
                  {drive.note && <p className="mcct-public-note">{drive.note}</p>}
                  {safeLink(drive.link) && (
                    <a href={safeLink(drive.link)} target="_blank" rel="noopener noreferrer">
                      Book / Enquire <span aria-hidden="true">↗</span>
                    </a>
                  )}
                </article>
              ))}
            </div>
          </div>
        )}

        {!!recent.length && (
          <div className="mcct-public-block">
            <div className="mcct-public-block-heading"><p className="mcct-public-overline">PAST 30 DAYS</p><h2>Recent hair donation drives</h2></div>
            <div className="mcct-public-drives">{recent.map((drive) => <article key={drive.id} className="mcct-public-drive">
              <div className="mcct-public-drive-date">{dateFormat.format(new Date(drive.date + "T12:00:00+05:30"))} · CONCLUDED</div>
              <h3>{drive.title}</h3><p className="mcct-public-location">{drive.city}</p>
              {drive.note && <p className="mcct-public-note">{drive.note}</p>}
              {safeLink(drive.link) && <a href={safeLink(drive.link)} target="_blank" rel="noopener noreferrer">View details</a>}
            </article>)}</div>
          </div>
        )}

        {!!(published.photos || []).length && (
          <div className="mcct-public-block">
            <div className="mcct-public-block-heading">
              <p className="mcct-public-overline">MOMENTS THAT MATTER</p>
              <h2>From our community</h2>
            </div>
            <div className="mcct-public-photos">
              {published.photos.slice(0, 8).map((photo) => (
                <figure key={photo.id} className="mcct-public-photo">
                  <img src={PUBLIC_MEDIA_BASE + photo.url} alt={photo.caption} loading="lazy" decoding="async" />
                  <figcaption>{photo.caption}</figcaption>
                </figure>
              ))}
            </div>
          </div>
        )}
      </div>
    </section>
  );
}
