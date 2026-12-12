import "./globals.css";

export const metadata = {
  title: "Ghar ki List: who fixes what at home",
  description: "Map who your household calls for each home job, spot the gaps, and get an honest next step when something breaks. Student prototype.",
};

export default function RootLayout({ children }) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
