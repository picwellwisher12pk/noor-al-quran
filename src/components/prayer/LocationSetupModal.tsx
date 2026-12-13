"use client";

import React, { useMemo, useState } from "react";
import { MapPin, Navigation, Search, Check, Globe, Loader2 } from "lucide-react";
import { Modal } from "@/components/common/Modal";
import { PRAYER_CITY_PRESETS, findNearestPresetCity } from "@/data/prayerCities";
import { PrayerLocation } from "@/types/prayer";
import { useLanguage } from "@/context/LanguageContext";

interface LocationSetupModalProps {
  isOpen: boolean;
  onClose: () => void;
  currentLocation: PrayerLocation | null;
  onSelectLocation: (location: PrayerLocation) => void;
}

export function LocationSetupModal({
  isOpen,
  onClose,
  currentLocation,
  onSelectLocation,
}: LocationSetupModalProps) {
  const { isUrdu } = useLanguage();
  const [tab, setTab] = useState<"cities" | "custom">("cities");
  const [search, setSearch] = useState("");
  const [gpsLoading, setGpsLoading] = useState(false);
  const [gpsError, setGpsError] = useState<string | null>(null);

  const [customName, setCustomName] = useState(currentLocation?.name || "");
  const [customLat, setCustomLat] = useState(
    currentLocation ? String(currentLocation.latitude) : "31.5204"
  );
  const [customLon, setCustomLon] = useState(
    currentLocation ? String(currentLocation.longitude) : "74.3587"
  );
  const [customTzHours, setCustomTzHours] = useState(
    currentLocation ? String(currentLocation.timezoneOffsetMinutes / 60) : "5"
  );
  const [customError, setCustomError] = useState<string | null>(null);

  const filteredCities = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return PRAYER_CITY_PRESETS;
    return PRAYER_CITY_PRESETS.filter(
      (c) =>
        c.name.toLowerCase().includes(q) ||
        c.country.toLowerCase().includes(q) ||
        (c.nameUr && c.nameUr.includes(q)) ||
        (c.countryUr && c.countryUr.includes(q))
    );
  }, [search]);

  const handleDetectGps = () => {
    if (typeof navigator === "undefined" || !navigator.geolocation) {
      setGpsError(
        isUrdu
          ? "اس ڈیوائس یا براؤزر میں GPS لوکیشن دستیاب نہیں ہے۔"
          : "Geolocation is not supported on this device/browser."
      );
      return;
    }

    setGpsLoading(true);
    setGpsError(null);

    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const lat = Number(pos.coords.latitude.toFixed(4));
        const lon = Number(pos.coords.longitude.toFixed(4));
        const nearest = findNearestPresetCity(lat, lon);
        const browserTzOffset = -new Date().getTimezoneOffset();
        const browserIana = Intl.DateTimeFormat().resolvedOptions().timeZone;

        const resolved: PrayerLocation = nearest
          ? {
              ...nearest,
              latitude: lat,
              longitude: lon,
              source: "gps",
            }
          : {
              name: isUrdu ? "میری موجودہ لوکیشن (GPS)" : `Current Location (${lat.toFixed(2)}, ${lon.toFixed(2)})`,
              country: browserIana || "GPS",
              latitude: lat,
              longitude: lon,
              timezoneOffsetMinutes: browserTzOffset,
              ianaTimezone: browserIana,
              source: "gps",
            };

        setGpsLoading(false);
        onSelectLocation(resolved);
        onClose();
      },
      (err) => {
        setGpsLoading(false);
        setGpsError(
          err.code === 1
            ? isUrdu
              ? "لوکیشن کی اجازت مسترد کر دی گئی۔ براہ کرم شہر منتخب کریں۔"
              : "Location permission denied. Please choose a city below."
            : isUrdu
              ? "لوکیشن حاصل کرنے میں دشواری پیش آئی۔ براہ کرم شہر منتخب کریں۔"
              : "Unable to detect GPS coordinates. Please select a city below."
        );
      },
      { enableHighAccuracy: false, timeout: 10000, maximumAge: 300000 }
    );
  };

  const handleSaveCustom = (e: React.FormEvent) => {
    e.preventDefault();
    const lat = Number(customLat);
    const lon = Number(customLon);
    const tzH = Number(customTzHours);

    if (!Number.isFinite(lat) || lat < -90 || lat > 90) {
      setCustomError(isUrdu ? "درست عرضِ بلد (-90 سے 90) درج کریں۔" : "Enter a valid latitude (-90 to 90).");
      return;
    }
    if (!Number.isFinite(lon) || lon < -180 || lon > 180) {
      setCustomError(isUrdu ? "درست طولِ بلد (-180 سے 180) درج کریں۔" : "Enter a valid longitude (-180 to 180).");
      return;
    }
    if (!Number.isFinite(tzH) || tzH < -12 || tzH > 14) {
      setCustomError(isUrdu ? "درست ٹائم زون (-12 سے +14) درج کریں۔" : "Enter a valid UTC offset (-12 to +14).");
      return;
    }

    setCustomError(null);
    onSelectLocation({
      name: customName.trim() || `${lat.toFixed(2)}, ${lon.toFixed(2)}`,
      country: isUrdu ? "کسٹم مقام" : "Custom Coordinates",
      latitude: lat,
      longitude: lon,
      timezoneOffsetMinutes: Math.round(tzH * 60),
      source: "manual",
    });
    onClose();
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      maxWidth="lg"
      title={
        <div className="flex items-center gap-2">
          <MapPin className="h-4 w-4 text-[var(--primary)]" />
          <span>{isUrdu ? "مقام اور شہر منتخب کریں" : "Select Location & City"}</span>
        </div>
      }
    >
      <div className="space-y-4">
        {/* GPS Auto-detect */}
        <button
          type="button"
          onClick={handleDetectGps}
          disabled={gpsLoading}
          className="w-full flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-[var(--primary)] text-white font-semibold text-sm hover:opacity-95 transition-opacity disabled:opacity-60 cursor-pointer"
        >
          {gpsLoading ? (
            <Loader2 className="h-4 w-4 animate-spin" />
          ) : (
            <Navigation className="h-4 w-4" />
          )}
          <span>
            {gpsLoading
              ? isUrdu
                ? "لوکیشن تلاش کی جا رہی ہے..."
                : "Detecting your coordinates..."
              : isUrdu
                ? "خودکار GPS لوکیشن حاصل کریں"
                : "Auto-Detect My Location (GPS)"}
          </span>
        </button>

        {gpsError && (
          <div className="p-2.5 rounded-xl bg-[var(--destructive)]/10 border border-[var(--destructive)]/30 text-xs text-[var(--destructive)]">
            {gpsError}
          </div>
        )}

        {/* Mode tabs */}
        <div className="grid grid-cols-2 gap-1.5 p-1 rounded-xl bg-[var(--surface-sunken)] border border-[var(--border-subtle)]">
          <button
            type="button"
            onClick={() => setTab("cities")}
            className={`py-1.5 px-3 rounded-lg text-xs font-semibold transition-all cursor-pointer ${
              tab === "cities"
                ? "bg-[var(--surface-raised)] text-[var(--foreground)] shadow-sm"
                : "text-[var(--muted-foreground)] hover:text-[var(--foreground)]"
            }`}
          >
            {isUrdu ? "شہروں کی فہرست" : "City Presets"}
          </button>
          <button
            type="button"
            onClick={() => setTab("custom")}
            className={`py-1.5 px-3 rounded-lg text-xs font-semibold transition-all cursor-pointer ${
              tab === "custom"
                ? "bg-[var(--surface-raised)] text-[var(--foreground)] shadow-sm"
                : "text-[var(--muted-foreground)] hover:text-[var(--foreground)]"
            }`}
          >
            {isUrdu ? "کسٹم عرض و طول" : "Custom Coordinates"}
          </button>
        </div>

        {tab === "cities" ? (
          <div className="space-y-3">
            <div className="relative">
              <Search className="h-4 w-4 text-[var(--muted-foreground)] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder={isUrdu ? "شہر یا ملک تلاش کریں (مثلاً لاہور)..." : "Search city or country (e.g. Lahore, London)..."}
                className="w-full pl-9 pr-3 py-2 rounded-xl bg-[var(--surface-sunken)] border border-[var(--border-subtle)] text-sm text-[var(--foreground)] placeholder:text-[var(--muted-foreground)] focus:outline-none focus:border-[var(--primary)]"
              />
            </div>

            <div className="max-h-72 overflow-y-auto space-y-1.5 pr-1">
              {filteredCities.length === 0 ? (
                <div className="py-8 text-center text-xs text-[var(--muted-foreground)]">
                  {isUrdu
                    ? "کوئی شہر نہیں ملا۔ کسٹم کوآرڈینیٹس استعمال کریں۔"
                    : "No matching city found. Use Custom Coordinates tab for exact lat/lng."}
                </div>
              ) : (
                filteredCities.map((city) => {
                  const isSelected = currentLocation?.id === city.id;
                  return (
                    <button
                      key={city.id}
                      type="button"
                      onClick={() => {
                        onSelectLocation(city);
                        onClose();
                      }}
                      className={`w-full flex items-center justify-between gap-3 px-3 py-2.5 rounded-xl border text-left transition-all cursor-pointer ${
                        isSelected
                          ? "bg-[var(--primary)]/10 border-[var(--primary)]/40 text-[var(--foreground)]"
                          : "bg-[var(--surface-card)] border-[var(--border-subtle)] hover:border-[var(--primary)]/30 hover:bg-[var(--hover-bg)] text-[var(--foreground)]"
                      }`}
                    >
                      <div className="min-w-0">
                        <div className="flex items-center gap-2">
                          <span className="text-sm font-semibold truncate">
                            {isUrdu && city.nameUr ? city.nameUr : city.name}
                          </span>
                          <span className="text-[11px] text-[var(--muted-foreground)] truncate">
                            {isUrdu && city.countryUr ? city.countryUr : city.country}
                          </span>
                        </div>
                        <div className="text-[11px] font-mono text-[var(--muted-foreground)]">
                          {city.latitude.toFixed(4)}°, {city.longitude.toFixed(4)}° · UTC
                          {city.timezoneOffsetMinutes >= 0 ? "+" : ""}
                          {city.timezoneOffsetMinutes / 60}
                        </div>
                      </div>
                      {isSelected && <Check className="h-4 w-4 text-[var(--primary)] shrink-0" />}
                    </button>
                  );
                })
              )}
            </div>
          </div>
        ) : (
          <form onSubmit={handleSaveCustom} className="space-y-3">
            <div>
              <label className="block text-xs font-medium text-[var(--muted-foreground)] mb-1">
                {isUrdu ? "مقام کا نام" : "Location Label"}
              </label>
              <input
                type="text"
                value={customName}
                onChange={(e) => setCustomName(e.target.value)}
                placeholder={isUrdu ? "مثلاً لاہور، گلبرگ" : "e.g. Lahore, Gulberg"}
                className="w-full px-3 py-2 rounded-xl bg-[var(--surface-sunken)] border border-[var(--border-subtle)] text-sm text-[var(--foreground)] focus:outline-none focus:border-[var(--primary)]"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
              <div>
                <label className="block text-xs font-medium text-[var(--muted-foreground)] mb-1">
                  {isUrdu ? "عرضِ بلد (Latitude)" : "Latitude"}
                </label>
                <input
                  type="number"
                  step="0.0001"
                  value={customLat}
                  onChange={(e) => setCustomLat(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl bg-[var(--surface-sunken)] border border-[var(--border-subtle)] text-sm font-mono text-[var(--foreground)] focus:outline-none focus:border-[var(--primary)]"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-[var(--muted-foreground)] mb-1">
                  {isUrdu ? "طولِ بلد (Longitude)" : "Longitude"}
                </label>
                <input
                  type="number"
                  step="0.0001"
                  value={customLon}
                  onChange={(e) => setCustomLon(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl bg-[var(--surface-sunken)] border border-[var(--border-subtle)] text-sm font-mono text-[var(--foreground)] focus:outline-none focus:border-[var(--primary)]"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-[var(--muted-foreground)] mb-1">
                  {isUrdu ? "UTC فرق (گھنٹے)" : "UTC Offset (hrs)"}
                </label>
                <input
                  type="number"
                  step="0.5"
                  value={customTzHours}
                  onChange={(e) => setCustomTzHours(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl bg-[var(--surface-sunken)] border border-[var(--border-subtle)] text-sm font-mono text-[var(--foreground)] focus:outline-none focus:border-[var(--primary)]"
                />
              </div>
            </div>

            {customError && (
              <div className="text-xs text-[var(--destructive)]">{customError}</div>
            )}

            <button
              type="submit"
              className="w-full flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-[var(--primary)] text-white text-sm font-semibold hover:opacity-95 transition-opacity cursor-pointer"
            >
              <Globe className="h-4 w-4" />
              <span>{isUrdu ? "محفوظ کریں" : "Apply Coordinates"}</span>
            </button>
          </form>
        )}
      </div>
    </Modal>
  );
}
