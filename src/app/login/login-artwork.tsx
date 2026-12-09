"use client";

import Image from "next/image";
import { useState } from "react";

type LoginArtworkProps = {
  image: "login-panel.jpg" | "login-banner.jpg";
  className: string;
  alt: string;
};

export default function LoginArtwork({
  image,
  className,
  alt,
}: LoginArtworkProps) {
  const [imageFailed, setImageFailed] = useState(false);

  return (
    <div
      className={`relative overflow-hidden ${
        imageFailed
          ? "bg-gradient-to-br from-[#14532d] via-[#174d31] to-[#0d3320]"
          : ""
      } ${className}`}
    >
      {imageFailed ? (
        <div className="absolute inset-0 flex items-center justify-center">
          <div className="relative aspect-[14/9] w-[65%] max-w-[280px]">
            <Image
              alt="TigerOrgs logo"
              className="object-contain"
              fill
              priority
              src="/assets/logo.png"
            />
          </div>
        </div>
      ) : (
        <Image
          alt={alt}
          className="object-cover"
          fill
          onError={() => setImageFailed(true)}
          priority
          sizes="(min-width: 768px) 50vw, 100vw"
          src={`/assets/${image}`}
          style={{ objectPosition: "center top" }}
        />
      )}
    </div>
  );
}
