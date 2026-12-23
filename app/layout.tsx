import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "SOBERANO // ELÍDIO V15",
  description: "Web App de desenvolvimento pessoal tático",
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="pt-BR" className="h-full">
      <body className="h-full bg-[#070709]">{children}</body>
    </html>
  );
}
