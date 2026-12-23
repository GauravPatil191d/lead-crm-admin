import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import LoginProvider from "@/context/LoginProvider";
import UserProvider from "@/context/UserProvider";
import { LeadProvider } from "@/context/LeadProvider";
import { UserAuditProvider } from "@/context/UserAuditProvider";
import "./globals.css";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "ITR Lead Management",
  description: "Sign in to your ITR Lead Management workspace.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="en"
      className={`${geistSans.variable} ${geistMono.variable} h-full antialiased`}
    >
      <body className="min-h-full flex flex-col">
        <LoginProvider>
          <UserProvider>
            <LeadProvider>
              <UserAuditProvider>{children}</UserAuditProvider>
            </LeadProvider>
          </UserProvider>
        </LoginProvider>
      </body>
    </html>
  );
}
