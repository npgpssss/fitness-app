import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Fitness and Habit Tracker",
  description: "A premium local-first personal fitness and habit tracker."
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
