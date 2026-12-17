import type { Metadata, Viewport } from "next";
import { Fredoka, Plus_Jakarta_Sans } from "next/font/google";
import "./globals.css";

const fredoka = Fredoka({ variable: "--font-fredoka", subsets: ["latin"], weight: ["500", "600"] });
const jakarta = Plus_Jakarta_Sans({ variable: "--font-jakarta", subsets: ["latin"] });

export const metadata: Metadata = {
  title: { default: "DogTour", template: "%s · DogTour" },
  description: "Encontre passeadores de cães verificados, com agenda, percursos e avaliações reais.",
  applicationName: "DogTour",
  appleWebApp: { capable: true, title: "DogTour", statusBarStyle: "default" },
};

export const viewport: Viewport = {
  themeColor: "#ff6b2c",
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover", // app: conteúdo vai até as bordas; as margens seguras ficam no CSS
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="pt-BR" className={`${fredoka.variable} ${jakarta.variable}`}>
      <body className="min-h-dvh font-sans antialiased">{children}</body>
    </html>
  );
}
