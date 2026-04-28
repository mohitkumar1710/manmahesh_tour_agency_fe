import { ReactNode } from "react";
import Navbar from "./Navbar";

export default function Layout({ children }: { children: ReactNode }) {
  return (
    <div className="min-h-screen bg-background">
      <Navbar />
      <main className="pt-24 md:pt-20 pb-16 page-fade">
        <div className="mx-auto max-w-7xl px-4 sm:px-6">{children}</div>
      </main>
    </div>
  );
}
