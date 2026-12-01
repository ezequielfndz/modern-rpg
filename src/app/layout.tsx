import type { Metadata } from "next";
import { Alegreya_Sans, Metamorphous } from "next/font/google";
import { Footer } from "@/components/layout/footer";
import { Header } from "@/components/layout/header";
import "./globals.css";

// Metamorphous solo existe en un peso (400); las negritas se desactivan en globals.css
// para que no se dibuje una negrita falsa.
const metamorphous = Metamorphous({
  variable: "--font-metamorphous",
  subsets: ["latin"],
  weight: "400",
});

// Fuente del texto y de los nombres de juegos: humanista y legible, con pesos reales.
const alegreya = Alegreya_Sans({
  variable: "--font-alegreya",
  subsets: ["latin"],
  weight: ["400", "500", "700"],
});

export const metadata: Metadata = {
  title: "Modern RPG | Reseñas de juegos RPG",
  description:
    "Reseñas, guías y trivias de juegos RPG, con la opinión de la comunidad.",
};

// Fija el tema antes de pintar la página para evitar un destello de otro color.
// Por defecto es oscuro; solo pasa a claro si la persona lo eligió.
const temaInicial = `(function(){try{var t=localStorage.getItem("theme");document.documentElement.dataset.theme=t==="light"?"light":"dark";}catch(e){document.documentElement.dataset.theme="dark";}})();`;

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="es"
      data-theme="dark"
      suppressHydrationWarning
      className={`${metamorphous.variable} ${alegreya.variable} h-full antialiased`}
    >
      <head>
        <script dangerouslySetInnerHTML={{ __html: temaInicial }} />
      </head>
      <body className="flex min-h-full flex-col bg-background font-sans text-foreground">
        <a
          href="#contenido"
          className="sr-only focus:not-sr-only focus:absolute focus:left-4 focus:top-4 focus:z-50 focus:rounded-md focus:bg-primary focus:px-4 focus:py-2 focus:text-primary-foreground"
        >
          Saltar al contenido
        </a>
        <Header />
        <main id="contenido" className="flex-1">
          {children}
        </main>
        <Footer />
      </body>
    </html>
  );
}
