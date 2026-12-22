import { Site } from "@/components/Site";

export default function SiteLayout({ children }: { children: React.ReactNode }) {
  return <Site>{children}</Site>;
}
