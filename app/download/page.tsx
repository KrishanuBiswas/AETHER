import type { Metadata } from "next";
import { DownloadClient } from "@/components/DownloadClient";

export const metadata: Metadata = {
  title: "Download & Install — AETHER",
  description:
    "Install AETHER on Web, iOS, Windows, macOS, Android Phone, and Android TV / Google TV with one universal release link.",
};

export default function DownloadPage() {
  return <DownloadClient />;
}
