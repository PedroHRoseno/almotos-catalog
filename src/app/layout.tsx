import type { Metadata, Viewport } from "next";
import localFont from "next/font/local";
import { AssistantWidget } from "@/components/assistant/assistant-widget";
import { CampaignBanner } from "@/components/campaign-banner";
import { getActiveCampaign } from "@/lib/catalog";
import { ThemeProvider } from "@/components/theme-provider";
import { THEME_BOOTSTRAP } from "@/lib/theme";
import "./globals.css";

// Fontes versionadas no repositório (subset latin, variáveis). O next/font/google
// baixa do Google no build e quebrava no CI quando o Google devolvia URL sem extensão.
const dmSans = localFont({
  src: "./fonts/dm-sans-latin.woff2",
  variable: "--font-dm-sans",
  weight: "100 1000",
  style: "normal",
  display: "swap",
});

const syne = localFont({
  src: "./fonts/syne-latin.woff2",
  variable: "--font-syne",
  weight: "400 800",
  style: "normal",
  display: "swap",
});

export const metadata: Metadata = {
  title: "AL Motos",
  description:
    "Motos selecionadas, prontas para rodar. Confira o estoque da Al Motos em Caruaru e fale direto com a nossa equipe pelo WhatsApp.",
  icons: {
    icon: [{ url: "/logo.png", type: "image/png" }],
    apple: [{ url: "/logo.png", type: "image/png" }],
  },
  openGraph: {
    title: "AL Motos",
    description:
      "Motos selecionadas, prontas para rodar. Confira o estoque da Al Motos em Caruaru.",
    type: "website",
    locale: "pt_BR",
  },
  other: {
    "facebook-domain-verification": "ihotlngh1sp8kfoyf45vqcw1d036qp",
  },
};

export const viewport: Viewport = {
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#f4f4f6" },
    { media: "(prefers-color-scheme: dark)", color: "#08080a" },
  ],
};

export default async function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const campaign = await getActiveCampaign();
  return (
    <html
      lang="pt-BR"
      suppressHydrationWarning
      data-campaign-theme={campaign?.theme}
      className={`${dmSans.variable} ${syne.variable} h-full antialiased`}
    >
      <head>
        <script dangerouslySetInnerHTML={{ __html: THEME_BOOTSTRAP }} />
      </head>
      <body className="min-h-full flex flex-col bg-canvas text-ink">
        <ThemeProvider>
          {campaign && <CampaignBanner campaign={campaign} />}
          {children}
          <AssistantWidget />
        </ThemeProvider>
      </body>
    </html>
  );
}
