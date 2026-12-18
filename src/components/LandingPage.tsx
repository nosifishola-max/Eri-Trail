import { useState } from "react";
import {
  ArrowRight,
  CheckCircle2,
  FileCheck2,
  PackageCheck,
  ReceiptText,
  Sparkles,
} from "lucide-react";
import { TransactionRecord } from "../types/transaction";
import { EriTrailWordmark } from "./BrandMark";
import { formatNaira, formatShortDate } from "../utils/formatters";

interface LandingPageProps {
  sampleTransaction: TransactionRecord;
  onGetStarted: () => void;
  onViewDemo: () => void;
  onOpenTransaction: (txId: string) => void;
  onOpenBuyerAck: (txId: string) => void;
  onOpenReceipt: (txId: string) => void;
}

export function LandingPage({
  sampleTransaction,
  onGetStarted,
  onViewDemo,
  onOpenTransaction,
  onOpenBuyerAck,
  onOpenReceipt,
}: LandingPageProps) {
  const [heroLoaded, setHeroLoaded] = useState(true);
  const [avatarLoaded, setAvatarLoaded] = useState(true);

  return (
    <div className="min-h-screen bg-[#FAF9F5] text-[#121815]">
      {/* 3-zone Top Navigation */}
      <header className="sticky top-0 z-30 border-b border-[#E3E0D6] bg-[#FAF9F5]/95 backdrop-blur-sm">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-4 sm:px-6 lg:px-8">
          <EriTrailWordmark />

          <nav className="hidden items-center gap-7 text-sm font-medium text-[#525E58] md:flex">
            <a href="#pillars" className="transition-colors hover:text-[#0E3B2C]">
              Three Pillars
            </a>
            <a href="#workflow" className="transition-colors hover:text-[#0E3B2C]">
              How It Works
            </a>
            <button
              type="button"
              onClick={() => onOpenReceipt(sampleTransaction.id)}
              className="cursor-pointer transition-colors hover:text-[#0E3B2C]"
            >
              Sample Receipt
            </button>
          </nav>

          <div className="flex items-center gap-3 shrink-0">
            <button
              type="button"
              onClick={onViewDemo}
              className="hidden sm:inline-flex cursor-pointer items-center justify-center rounded-lg border border-[#D4D0C5] bg-white px-4 py-2 text-sm font-semibold text-[#0E3B2C] transition-colors hover:bg-[#F3F1EA]"
            >
              View Demo
            </button>
            <button
              type="button"
              onClick={onGetStarted}
              className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg bg-[#0E3B2C] px-4 py-2 text-sm font-semibold text-white transition-colors hover:bg-[#154E3B]"
            >
              Get Started
              <ArrowRight className="h-4 w-4" />
            </button>
          </div>
        </div>
      </header>

      {/* Hero Section */}
      <section className="mx-auto max-w-6xl px-4 pb-14 pt-10 sm:px-6 sm:pt-14 lg:px-8 lg:pb-20 lg:pt-16">
        <div className="grid items-center gap-10 lg:grid-cols-12 lg:gap-12">
          <div className="lg:col-span-6">
            <p className="font-mono text-xs font-medium uppercase tracking-[0.14em] text-[#9E6F1D]">
              Nigerian Social-Commerce Documentation · Hackathon Prototype
            </p>
            <h1 className="text-balance mt-3 font-display text-4xl font-bold leading-[1.08] tracking-tight text-[#0E3B2C] sm:text-5xl">
              Every transaction deserves proof.
            </h1>
            <p className="mt-5 max-w-xl text-base leading-relaxed text-[#525E58] sm:text-lg">
              Orders happen fast across WhatsApp, Instagram DMs, and Facebook—while payment claims,
              item agreements, and delivery outcomes stay buried in chat threads. EriTrail turns
              conversations into structured transaction records, separate buyer acknowledgements, and
              printable proof.
            </p>

            <div className="mt-7 flex flex-wrap items-center gap-3.5">
              <button
                type="button"
                onClick={onGetStarted}
                className="inline-flex cursor-pointer items-center gap-2 rounded-lg bg-[#0E3B2C] px-5 py-3 text-sm font-semibold text-white shadow-sm transition-colors hover:bg-[#154E3B]"
              >
                <Sparkles className="h-4 w-4 text-[#CCA049]" />
                Get Started — Try AI Order Assistant
              </button>
              <button
                type="button"
                onClick={onViewDemo}
                className="inline-flex cursor-pointer items-center gap-2 rounded-lg border border-[#D4D0C5] bg-white px-5 py-3 text-sm font-semibold text-[#0E3B2C] transition-colors hover:bg-[#F3F1EA]"
              >
                View Demo Workspace
                <ArrowRight className="h-4 w-4" />
              </button>
            </div>

            <div className="mt-8 flex flex-wrap items-center gap-x-5 gap-y-2 border-t border-[#E3E0D6] pt-5 text-xs text-[#525E58]">
              <span>Every transaction.</span>
              <span className="text-[#C9C4B8]">·</span>
              <span>Every acknowledgement.</span>
              <span className="text-[#C9C4B8]">·</span>
              <span>Every proof.</span>
              <span className="text-[#C9C4B8]">·</span>
              <span className="font-medium text-[#0E3B2C]">No login required for judges</span>
            </div>
          </div>

          {/* Right: Editorial Visual + Anchored Transaction Preview Card */}
          <div className="lg:col-span-6">
            <div className="relative overflow-hidden rounded-2xl border border-[#E3E0D6] bg-white shadow-sm">
              <div className="aspect-[16/10] w-full overflow-hidden bg-[#E7F0EC]">
                {heroLoaded ? (
                  <img
                    src="/src/assets/images/hero_lagos_commerce_1797599703916.jpg"
                    alt="Nigerian social-commerce seller organizing orders in Lagos"
                    referrerPolicy="no-referrer"
                    onError={() => setHeroLoaded(false)}
                    className="h-full w-full object-cover"
                  />
                ) : (
                  <div className="flex h-full w-full items-center justify-center bg-[#0E3B2C]/10 p-6 text-sm text-[#0E3B2C]">
                    Zuri Essentials Lagos — Order Documentation Studio
                  </div>
                )}
              </div>

              {/* Grounded Record Snapshot */}
              <div className="border-t border-[#E3E0D6] bg-white p-5 sm:p-6">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-3">
                    <div className="h-9 w-9 shrink-0 overflow-hidden rounded-full border border-[#E3E0D6] bg-[#E7F0EC]">
                      {avatarLoaded ? (
                        <img
                          src="/src/assets/images/seller_avatar_zuri_1797599704771.jpg"
                          alt={sampleTransaction.seller.ownerName}
                          referrerPolicy="no-referrer"
                          onError={() => setAvatarLoaded(false)}
                          className="h-full w-full object-cover"
                        />
                      ) : (
                        <div className="flex h-full w-full items-center justify-center text-xs font-semibold text-[#0E3B2C]">
                          TA
                        </div>
                      )}
                    </div>
                    <div>
                      <p className="text-xs font-semibold text-[#0E3B2C]">
                        {sampleTransaction.seller.businessName}
                      </p>
                      <p className="text-xs text-[#525E58]">
                        {sampleTransaction.channel} · {formatShortDate(sampleTransaction.createdAt)}
                      </p>
                    </div>
                  </div>
                  <span className="font-mono text-xs font-semibold text-[#0E3B2C]">
                    {sampleTransaction.reference}
                  </span>
                </div>

                <div className="mt-4 grid grid-cols-1 gap-3 border-t border-[#F0EDE4] pt-4 sm:grid-cols-3">
                  <div>
                    <p className="text-[11px] uppercase tracking-wider text-[#525E58]">Buyer</p>
                    <p className="mt-0.5 text-sm font-semibold text-[#121815]">
                      {sampleTransaction.buyer.name}
                    </p>
                    <p className="text-xs text-[#525E58]">
                      {sampleTransaction.buyer.deliveryDestination}
                    </p>
                  </div>
                  <div>
                    <p className="text-[11px] uppercase tracking-wider text-[#525E58]">Item &amp; Total</p>
                    <p className="mt-0.5 text-sm font-semibold text-[#121815]">
                      {sampleTransaction.items[0]?.description}
                    </p>
                    <p className="tabular-nums text-xs font-semibold text-[#0E3B2C]">
                      {formatNaira(sampleTransaction.totalAmount)}
                    </p>
                  </div>
                  <div>
                    <p className="text-[11px] uppercase tracking-wider text-[#525E58]">Evidence State</p>
                    <p className="mt-0.5 flex items-center gap-1.5 text-xs font-semibold text-[#0E3B2C]">
                      <CheckCircle2 className="h-3.5 w-3.5 text-[#0E3B2C]" />
                      Purchase Acknowledged
                    </p>
                    <p className="mt-0.5 text-xs text-[#9E6F1D]">
                      Delivery confirmation pending
                    </p>
                  </div>
                </div>

                <div className="mt-4 flex flex-wrap items-center gap-3 border-t border-[#F0EDE4] pt-4 text-xs font-semibold">
                  <button
                    type="button"
                    onClick={() => onOpenTransaction(sampleTransaction.id)}
                    className="cursor-pointer text-[#0E3B2C] underline-offset-4 hover:underline"
                  >
                    Inspect Record →
                  </button>
                  <span className="text-[#D4D0C5]">|</span>
                  <button
                    type="button"
                    onClick={() => onOpenBuyerAck(sampleTransaction.id)}
                    className="cursor-pointer text-[#525E58] underline-offset-4 hover:text-[#0E3B2C] hover:underline"
                  >
                    Preview Buyer Ack Page
                  </button>
                  <span className="text-[#D4D0C5]">|</span>
                  <button
                    type="button"
                    onClick={() => onOpenReceipt(sampleTransaction.id)}
                    className="cursor-pointer text-[#525E58] underline-offset-4 hover:text-[#0E3B2C] hover:underline"
                  >
                    View Printable Receipt
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Three Pillars */}
      <section id="pillars" className="border-y border-[#E3E0D6] bg-white py-14 sm:py-16">
        <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
          <div className="max-w-2xl">
            <p className="font-mono text-xs font-medium uppercase tracking-[0.14em] text-[#9E6F1D]">
              Core Architecture
            </p>
            <h2 className="mt-2 font-display text-2xl font-bold tracking-tight text-[#0E3B2C] sm:text-3xl">
              Built around three distinct layers of proof
            </h2>
            <p className="mt-2.5 text-sm leading-relaxed text-[#525E58] sm:text-base">
              EriTrail focuses strictly on documenting commerce agreements and evidence—keeping pre-delivery
              intent separate from post-arrival delivery verification.
            </p>
          </div>

          <div className="mt-10 grid gap-6 md:grid-cols-3">
            <article className="flex flex-col justify-between rounded-xl border border-[#E3E0D6] bg-[#FAF9F5] p-6">
              <div>
                <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-[#0E3B2C] text-white">
                  <ReceiptText className="h-5 w-5" />
                </div>
                <p className="mt-5 font-mono text-xs uppercase tracking-wider text-[#9E6F1D]">
                  Pillar 01
                </p>
                <h3 className="mt-1 font-display text-lg font-bold text-[#0E3B2C]">
                  Transaction documentation
                </h3>
                <p className="mt-2.5 text-sm leading-relaxed text-[#525E58]">
                  Paste messy WhatsApp or Instagram chats. EriTrail structures buyer details, items,
                  quantities, ₦ amounts, and payment statements while flagging missing fields without
                  inventing data.
                </p>
              </div>
              <p className="mt-5 border-t border-[#E3E0D6] pt-3 text-xs font-medium text-[#0E3B2C]">
                Seller reviews &amp; approves every field
              </p>
            </article>

            <article className="flex flex-col justify-between rounded-xl border border-[#E3E0D6] bg-[#FAF9F5] p-6">
              <div>
                <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-[#0E3B2C] text-white">
                  <FileCheck2 className="h-5 w-5" />
                </div>
                <p className="mt-5 font-mono text-xs uppercase tracking-wider text-[#9E6F1D]">
                  Pillar 02
                </p>
                <h3 className="mt-1 font-display text-lg font-bold text-[#0E3B2C]">
                  Purchase acknowledgement
                </h3>
                <p className="mt-2.5 text-sm leading-relaxed text-[#525E58]">
                  Share a dedicated mobile page before dispatch so the buyer explicitly confirms what
                  they ordered, the total price, and destination—completely separate from delivery proof.
                </p>
              </div>
              <p className="mt-5 border-t border-[#E3E0D6] pt-3 text-xs font-medium text-[#0E3B2C]">
                Locks order intent before transit
              </p>
            </article>

            <article className="flex flex-col justify-between rounded-xl border border-[#E3E0D6] bg-[#FAF9F5] p-6">
              <div>
                <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-[#0E3B2C] text-white">
                  <PackageCheck className="h-5 w-5" />
                </div>
                <p className="mt-5 font-mono text-xs uppercase tracking-wider text-[#9E6F1D]">
                  Pillar 03
                </p>
                <h3 className="mt-1 font-display text-lg font-bold text-[#0E3B2C]">
                  Delivery confirmation
                </h3>
                <p className="mt-2.5 text-sm leading-relaxed text-[#525E58]">
                  When goods arrive, a separate buyer page records whether the package was received and
                  correct, damaged, incorrect, partial, or not received—completing the digital receipt.
                </p>
              </div>
              <p className="mt-5 border-t border-[#E3E0D6] pt-3 text-xs font-medium text-[#0E3B2C]">
                Timestamped post-arrival evidence
              </p>
            </article>
          </div>
        </div>
      </section>

      {/* Judge Quick-Start Workflow Strip */}
      <section id="workflow" className="mx-auto max-w-6xl px-4 py-14 sm:px-6 lg:px-8">
        <div className="rounded-2xl border border-[#E3E0D6] bg-[#0E3B2C] p-6 text-white sm:p-10">
          <div className="grid items-center gap-8 lg:grid-cols-12">
            <div className="lg:col-span-7">
              <p className="font-mono text-xs uppercase tracking-[0.14em] text-[#CCA049]">
                Interactive Demo Journey
              </p>
              <h2 className="mt-2 font-display text-2xl font-bold tracking-tight text-white sm:text-3xl">
                Walk through the complete seller-to-buyer proof trail in 60 seconds
              </h2>
              <p className="mt-3 max-w-xl text-sm leading-relaxed text-white/80">
                All demo records are pre-loaded in local browser storage so you can extract new orders
                with AI, confirm bank transfers as the seller, submit buyer acknowledgements, log
                delivery outcomes, and print digital receipts immediately.
              </p>
            </div>
            <div className="flex flex-col gap-3 sm:flex-row lg:col-span-5 lg:justify-end">
              <button
                type="button"
                onClick={onGetStarted}
                className="inline-flex cursor-pointer items-center justify-center gap-2 rounded-lg bg-[#B8862D] px-5 py-3 text-sm font-semibold text-white transition-colors hover:bg-[#9E6F1D]"
              >
                <Sparkles className="h-4 w-4" />
                Open AI Assistant
              </button>
              <button
                type="button"
                onClick={onViewDemo}
                className="inline-flex cursor-pointer items-center justify-center gap-2 rounded-lg border border-white/25 bg-white/10 px-5 py-3 text-sm font-semibold text-white transition-colors hover:bg-white/20"
              >
                Explore Dashboard
              </button>
            </div>
          </div>
        </div>
      </section>

      <footer className="border-t border-[#E3E0D6] bg-[#FAF9F5] py-7">
        <div className="mx-auto flex max-w-6xl flex-col items-start justify-between gap-3 px-4 text-xs text-[#525E58] sm:flex-row sm:items-center sm:px-6 lg:px-8">
          <div className="flex items-center gap-3">
            <span className="font-display font-bold text-[#0E3B2C]">EriTrail</span>
            <span>·</span>
            <span>Every transaction. Every acknowledgement. Every proof.</span>
          </div>
          <p>Interactive prototype · Demo data stored locally in browser</p>
        </div>
      </footer>
    </div>
  );
}
