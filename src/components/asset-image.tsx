"use client";

import Image from "next/image";
import { useState } from "react";
import type { UiAsset } from "@/lib/ui-assets";

type AssetImageProps = {
  filename?: UiAsset | null;
  source?: string;
  alt: string;
  className: string;
  fallback?: "logo" | "avatar" | "illustration" | "cover";
  fit?: "cover" | "contain";
  initials?: string;
  sizes?: string;
};

export default function AssetImage({
  filename,
  source,
  alt,
  className,
  fallback = "illustration",
  fit = "cover",
  initials,
  sizes = "(max-width: 640px) 100vw, 640px",
}: AssetImageProps) {
  const [loaded, setLoaded] = useState(false);
  const [usingFallback, setUsingFallback] = useState(false);
  const imageSource = usingFallback
    ? filename
      ? `/assets/${filename}`
      : null
    : source ?? (filename ? `/assets/${filename}` : null);

  return (
    <div
      className={`relative isolate overflow-hidden ${className}`}
      aria-label={!loaded ? alt : undefined}
      aria-hidden={alt.length === 0 ? true : undefined}
      role={!loaded ? "img" : undefined}
    >
      {!loaded && (
        <div
          aria-hidden="true"
          className={`absolute inset-0 flex items-center justify-center ${
            fallback === "avatar"
              ? "rounded-full bg-forest text-sm font-bold text-white"
              : fallback === "logo"
                ? "bg-forest text-lg font-black tracking-tight text-gold"
                : fallback === "cover"
                  ? "bg-gradient-to-br from-forest via-emerald-800 to-gold/70"
                  : "bg-gradient-to-br from-emerald-50 via-white to-amber-100 text-forest"
          }`}
        >
          {fallback === "avatar" ? (
            <span>{initials?.slice(0, 2).toUpperCase() ?? "TO"}</span>
          ) : fallback === "logo" ? (
            <span>TO</span>
          ) : (
            <svg
              aria-hidden="true"
              className="h-10 w-10 opacity-60"
              fill="none"
              viewBox="0 0 48 48"
            >
              <path
                d="M8 36 19 23l7 8 6-7 8 12H8Z"
                fill="currentColor"
                opacity=".2"
              />
              <circle cx="18" cy="15" r="4" fill="currentColor" opacity=".45" />
              <path
                d="M8 40h32M11 8h26"
                stroke="currentColor"
                strokeLinecap="round"
                strokeWidth="2"
                opacity=".45"
              />
            </svg>
          )}
        </div>
      )}
      {imageSource && (
        <Image
          alt={loaded ? alt : ""}
          className={`${fit === "cover" ? "object-cover" : "object-contain"} transition-opacity duration-200 ${
            loaded ? "opacity-100" : "opacity-0"
          }`}
          fill
          aria-hidden={!loaded}
          onError={() => {
            setLoaded(false);
            if (source && !usingFallback && filename) {
              setUsingFallback(true);
            }
          }}
          onLoad={() => setLoaded(true)}
          sizes={sizes}
          src={imageSource}
          unoptimized
        />
      )}
    </div>
  );
}
