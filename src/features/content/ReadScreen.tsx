'use client';

import Image from 'next/image';
import { useSearchParams } from 'next/navigation';
import {
  ArrowLeft,
  Bookmark,
  Building2,
  CheckCircle2,
  ChevronRight,
  Clock,
  Coffee,
  Download,
  Eye,
  FileText,
  MapPin,
  Pause,
  Play,
  Radio,
  Search,
} from 'lucide-react';
import { useEffect, useMemo, useRef, useState } from 'react';
import { BottomNav } from '@/components/navigation/BottomNav';
import { SessionGate } from '@/components/sessions/SessionGate';
import { EDITORIAL_MEDIA_MAP } from '@/lib/assets/catalog-assets';
import { useCafeStore } from '@/store/cafe-store';
import { EditorialArticle } from '@/types/domain';

const FILTER_TABS = ['All', 'Tenders', 'Politics', 'Health', 'Podcasts'] as const;

export function ReadScreen() {
  const searchParams = useSearchParams();
  const initialArticleSlug = searchParams.get('article');

  const session = useCafeStore((s) => s.session);
  const articles = useCafeStore((s) => s.articles);
  const showToast = useCafeStore((s) => s.showToast);

  const [search, setSearch] = useState('');
  const [activeTab, setActiveTab] = useState<string>('All');
  const [bookmarks, setBookmarks] = useState<string[]>([]);
  const [selectedArticle, setSelectedArticle] =
    useState<EditorialArticle | null>(null);
  const [tocOpen, setTocOpen] = useState(false);
  const [isPlaying, setIsPlaying] = useState(false);
  const [audioProgress, setAudioProgress] = useState(16);
  const audioRef = useRef<HTMLAudioElement | null>(null);

  useEffect(() => {
    if (initialArticleSlug && articles.length > 0) {
      const match = articles.find((a) => a.slug === initialArticleSlug);
      if (match) setSelectedArticle(match);
    }
  }, [initialArticleSlug, articles]);

  const featuredArticle = articles[0];
  const podcastArticle =
    articles.find((a) => a.filterCategory === 'Podcasts' && a.audioPath) ??
    articles.find((a) => a.hasAudio && a.audioPath);

  useEffect(() => {
    const audio = audioRef.current;
    if (!audio) return;
    const onTimeUpdate = () => {
      if (audio.duration > 0) {
        setAudioProgress(Math.round((audio.currentTime / audio.duration) * 100));
      }
    };
    const onEnded = () => {
      setIsPlaying(false);
      setAudioProgress(0);
    };
    audio.addEventListener('timeupdate', onTimeUpdate);
    audio.addEventListener('ended', onEnded);
    return () => {
      audio.removeEventListener('timeupdate', onTimeUpdate);
      audio.removeEventListener('ended', onEnded);
      audio.pause();
    };
  }, []);

  const toggleAudio = async () => {
    const audio = audioRef.current;
    if (!audio) return;
    if (isPlaying) {
      audio.pause();
      setIsPlaying(false);
    } else {
      try {
        await audio.play();
        setIsPlaying(true);
      } catch {
        setIsPlaying(false);
      }
    }
  };

  const toggleBookmark = (id: string) => {
    setBookmarks((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id],
    );
  };

  const filteredArticles = useMemo(() => {
    const q = search.trim().toLowerCase();
    return articles.filter((a) => {
      const matchesTab = activeTab === 'All' || a.filterCategory === activeTab;
      const matchesQuery =
        !q ||
        a.title.toLowerCase().includes(q) ||
        a.summary.toLowerCase().includes(q) ||
        a.categoryBadge.toLowerCase().includes(q);
      return matchesTab && matchesQuery;
    });
  }, [articles, activeTab, search]);

  // Tender Detail / Article Reader View matching Screenshot 2026-12-02 213120.png & 213134.png
  if (selectedArticle) {
    const relatedDispatches = articles
      .filter((a) => a.id !== selectedArticle.id)
      .slice(0, 2);
    const heroPhoto = selectedArticle.isTender
      ? EDITORIAL_MEDIA_MAP.tenderSurveyHero
      : selectedArticle.imagePath;
    const firstParagraph = selectedArticle.body[0] ?? '';
    const dropCapChar = firstParagraph.charAt(0);
    const firstParaRest = firstParagraph.slice(1);

    return (
      <SessionGate>
        <div className="flex min-h-[100dvh] flex-col bg-[#FAF7F2] pb-24">
          {/* Top Bar */}
          <header className="sticky top-0 z-20 flex items-center justify-between border-b border-[#EFE8DE] bg-[#FAF7F2] px-4 py-3">
            <button
              type="button"
              onClick={() => {
                setSelectedArticle(null);
                setTocOpen(false);
              }}
              aria-label="Back to Explore"
              className="flex h-9 w-9 items-center justify-center rounded-full border border-[#EAE2D7] bg-white text-[#1C1512]"
            >
              <ArrowLeft className="h-4 w-4" />
            </button>
            <button
              type="button"
              onClick={() => toggleBookmark(selectedArticle.id)}
              aria-label="Bookmark article"
              className={`flex h-9 w-9 items-center justify-center rounded-full ${
                bookmarks.includes(selectedArticle.id)
                  ? 'bg-[#2D7E4E] text-white'
                  : 'bg-[#1C1512] text-white'
              }`}
            >
              <Bookmark className="h-4 w-4" />
            </button>
          </header>

          <main className="space-y-4 px-4 pt-4">
            {/* Hero Image + Caption */}
            <div>
              <div className="relative h-48 w-full overflow-hidden rounded-[20px] bg-[#EFE7DC]">
                <Image
                  src={heroPhoto}
                  alt={selectedArticle.title}
                  fill
                  sizes="420px"
                  className="object-cover"
                  priority
                />
              </div>
              {selectedArticle.imageCaption && (
                <p className="mt-2 text-[11px] italic leading-snug text-[#7A6F68]">
                  {selectedArticle.imageCaption}
                </p>
              )}
            </div>

            {/* Metadata & Category Pill */}
            <div className="space-y-1.5">
              {(selectedArticle.publishedDate || selectedArticle.tenderRef) && (
                <div className="text-[11px] text-[#7A6F68]">
                  {selectedArticle.publishedDate && (
                    <p>
                      {selectedArticle.publishedDate} • {selectedArticle.readMinutes} min
                      read
                    </p>
                  )}
                  {selectedArticle.tenderRef && (
                    <p className="font-medium text-[#5A504A]">
                      {selectedArticle.tenderRef}
                    </p>
                  )}
                </div>
              )}

              <span className="inline-flex items-center gap-1.5 rounded-full bg-[#E1F3E8] px-3 py-1 text-[10px] font-bold tracking-wider text-[#226A41] uppercase">
                <span className="h-1.5 w-1.5 rounded-full bg-[#226A41]" />
                {selectedArticle.categoryBadge}
              </span>
            </div>

            {/* Headline & Summary */}
            <div className="space-y-2">
              <h1 className="font-serif-editorial text-[26px] leading-[1.14] font-bold tracking-tight text-[#1C1512]">
                {selectedArticle.title}
              </h1>
              <p className="text-sm leading-relaxed text-[#5F544D]">
                {selectedArticle.summary}
              </p>
            </div>

            {/* Key Procurement Data 2x2 Grid */}
            {selectedArticle.procurementData && (
              <section className="space-y-2.5 pt-1">
                <div className="flex items-center justify-between">
                  <h2 className="text-sm font-bold text-[#1C1512]">
                    Key Procurement Data
                  </h2>
                  <span className="rounded-md border border-[#E5DDD1] bg-white px-2 py-0.5 text-[10px] font-bold tracking-wider text-[#6F635B] uppercase">
                    ICB STANDARD
                  </span>
                </div>
                <div className="grid grid-cols-2 gap-2.5">
                  {selectedArticle.procurementData.map((metric) => (
                    <div
                      key={metric.label}
                      className={`rounded-2xl border p-3 ${
                        metric.highlight
                          ? 'border-[#F3CBB6] bg-[#FCE8DC]'
                          : 'border-[#EAE2D7] bg-white'
                      }`}
                    >
                      <p className="text-[10px] font-bold tracking-wider text-[#7A6F68] uppercase">
                        {metric.label}
                      </p>
                      <p className="mt-1 text-lg font-bold text-[#1C1512]">
                        {metric.value}
                      </p>
                      <p className="mt-0.5 text-[11px] text-[#6F635B]">
                        {metric.sublabel}
                      </p>
                    </div>
                  ))}
                </div>
              </section>
            )}

            {/* Editorial Body with Drop Cap */}
            {firstParagraph && (
              <p className="text-[14px] leading-relaxed text-[#2D2420]">
                <span className="float-left mr-2.5 font-serif-editorial text-[42px] leading-[0.85] font-bold text-[#1C1512]">
                  {dropCapChar}
                </span>
                {firstParaRest}
              </p>
            )}

            {selectedArticle.sectionHeading && (
              <h2 className="pt-2 text-base font-bold text-[#1C1512]">
                {selectedArticle.sectionHeading}
              </h2>
            )}

            {selectedArticle.body.slice(1).map((para, idx) => (
              <p key={idx} className="text-[14px] leading-relaxed text-[#2D2420]">
                {para}
              </p>
            ))}

            {/* Pull Quote Card */}
            {selectedArticle.quote && (
              <blockquote className="rounded-2xl border-l-4 border-[#2D7E4E] bg-[#EFECE5] p-4">
                <p className="text-xs italic leading-relaxed text-[#2D2420]">
                  {selectedArticle.quote}
                </p>
                {selectedArticle.quoteAuthor && (
                  <footer className="mt-2.5 flex items-center gap-2 text-[11px] font-semibold text-[#5F544D]">
                    <span className="flex h-5 w-5 items-center justify-center rounded-full bg-[#2D7E4E] text-[10px] font-bold text-white">
                      B
                    </span>
                    <span>{selectedArticle.quoteAuthor}</span>
                  </footer>
                )}
              </blockquote>
            )}

            {/* Mandatory Submission Criteria */}
            {selectedArticle.criteria && selectedArticle.criteria.length > 0 && (
              <section className="space-y-2.5 pt-1">
                <h2 className="text-sm font-bold text-[#1C1512]">
                  Mandatory Submission Criteria
                </h2>
                <ul className="space-y-2">
                  {selectedArticle.criteria.map((item, idx) => (
                    <li
                      key={idx}
                      className="flex items-start gap-2.5 rounded-xl border border-[#EAE2D7] bg-white p-3 text-xs leading-relaxed text-[#433A35]"
                    >
                      <CheckCircle2
                        className="mt-0.5 h-4 w-4 shrink-0 text-[#2D7E4E]"
                        aria-hidden="true"
                      />
                      <span>{item}</span>
                    </li>
                  ))}
                </ul>
              </section>
            )}

            {/* Full Tender Dossier & BoQ */}
            {selectedArticle.dossier && (
              <section className="rounded-2xl border border-[#EAE2D7] bg-white p-4 shadow-2xs">
                <div className="flex items-start gap-3">
                  <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#2B1B14] text-white">
                    <FileText className="h-5 w-5" aria-hidden="true" />
                  </div>
                  <div>
                    <h2 className="text-sm font-bold text-[#1C1512]">
                      {selectedArticle.dossier.title}
                    </h2>
                    <p className="text-[11px] text-[#7A6F68]">
                      {selectedArticle.dossier.meta}
                    </p>
                  </div>
                </div>
                <p className="mt-3 text-xs leading-relaxed text-[#5F544D]">
                  {selectedArticle.dossier.summary}
                </p>

                <div className="mt-3 flex items-start gap-2 rounded-xl bg-[#FAF7F2] p-3 text-xs text-[#433A35]">
                  <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-[#6F635B]" />
                  <div>
                    <p className="font-bold text-[#1C1512]">
                      Physical Sealed Submission Box
                    </p>
                    <p className="mt-0.5 text-[11px] text-[#6F635B]">
                      {selectedArticle.dossier.submissionBox}
                    </p>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => setTocOpen((v) => !v)}
                  className="mt-3 flex min-h-[40px] w-full items-center justify-center gap-2 rounded-xl bg-[#EFE9DF] text-xs font-semibold text-[#1C1512]"
                >
                  <Eye className="h-3.5 w-3.5" />
                  {tocOpen ? 'Hide Table of Contents' : 'Preview Table of Contents'}
                </button>

                {tocOpen && (
                  <ul className="mt-2.5 space-y-1 rounded-xl border border-[#EAE2D7] bg-[#FAF7F2] p-3 text-[11px] text-[#433A35]">
                    <li>1. Section I — Invitation &amp; Instructions to Bidders</li>
                    <li>2. Section II — Corridor Architectural Schematics</li>
                    <li>3. Section III — Bill of Quantities (BoQ) Summary</li>
                    <li>4. Section IV — Sample Contract &amp; Bid Security Forms</li>
                  </ul>
                )}
              </section>
            )}

            {/* Buna Reading Lounge Active Pill */}
            <div className="flex items-center justify-between gap-2 rounded-xl border border-[#EAE2D7] bg-[#F5EFE6] px-3.5 py-2.5 text-[11px]">
              <span className="inline-flex items-center gap-2 font-bold text-[#1C1512]">
                <Coffee className="h-3.5 w-3.5 text-[#3B5943]" />
                Buna Reading Lounge • Table {session.tableNumber} Active
              </span>
              <span className="text-[#6F635B]">Complimentary Gazette Access</span>
            </div>

            {/* Related Dispatches */}
            {relatedDispatches.length > 0 && (
              <section className="space-y-2.5 pt-1">
                <div className="flex items-center justify-between">
                  <h2 className="text-sm font-bold text-[#1C1512]">
                    Related Dispatches
                  </h2>
                  <button
                    type="button"
                    onClick={() => setSelectedArticle(null)}
                    className="text-xs font-semibold text-[#3B5943]"
                  >
                    View All
                  </button>
                </div>
                <div className="space-y-2">
                  {relatedDispatches.map((rel) => (
                    <button
                      key={rel.id}
                      type="button"
                      onClick={() => {
                        setSelectedArticle(rel);
                        setTocOpen(false);
                      }}
                      className="flex w-full items-center gap-3 rounded-2xl border border-[#EAE2D7] bg-white p-2.5 text-left"
                    >
                      <div className="relative h-12 w-12 shrink-0 overflow-hidden rounded-xl bg-[#EFE7DC]">
                        <Image
                          src={rel.imagePath}
                          alt={rel.title}
                          fill
                          sizes="48px"
                          className="object-cover"
                        />
                      </div>
                      <div className="min-w-0 flex-1">
                        <p className="text-[10px] font-bold tracking-wider text-[#3B5943] uppercase">
                          {rel.categoryBadge}
                        </p>
                        <p className="truncate text-xs font-bold text-[#1C1512]">
                          {rel.title}
                        </p>
                        <p className="text-[11px] text-[#7A6F68]">
                          {rel.readMinutes} min read • {rel.publishedDate ?? 'Today'}
                        </p>
                      </div>
                      <ChevronRight className="h-4 w-4 shrink-0 text-[#8D8179]" />
                    </button>
                  ))}
                </div>
              </section>
            )}
          </main>

          {selectedArticle.isTender && (
            <footer className="fixed bottom-0 left-1/2 z-30 w-full max-w-[460px] -translate-x-1/2 border-t border-[#EAE2D7] bg-[#FAF7F2] px-4 pt-3 pb-4 safe-pb">
              <button
                type="button"
                onClick={() =>
                  showToast(
                    'info',
                    'Sample tender brief previewed (mock reading lounge document).',
                  )
                }
                className="flex min-h-[50px] w-full items-center justify-center gap-2 rounded-full bg-[#1C1512] px-6 text-sm font-semibold text-white shadow-lg"
              >
                <Download className="h-4 w-4" aria-hidden="true" />
                Download RFP Document
              </button>
            </footer>
          )}
        </div>
      </SessionGate>
    );
  }

  // Explore / Read Page matching Screenshot 2026-12-02 213050.png
  return (
    <SessionGate>
      <div className="flex min-h-[100dvh] flex-col bg-[#FAF7F2] pb-28">
        <header className="px-4 pt-5 pb-3 safe-pt">
          <p className="text-[10px] font-bold tracking-[0.14em] text-[#8D8179] uppercase">
            TABLE {session.tableNumber} • {session.branchName.toUpperCase()} ROASTERY
          </p>
          <h1 className="mt-1 text-[25px] leading-[1.15] font-bold tracking-tight text-[#1C1512]">
            Explore Today&apos;s
            <br />
            News &amp; Addis Briefs
          </h1>

          {/* Search Bar matching Explore Page */}
          <div className="mt-3.5 flex items-center gap-2">
            <label htmlFor="read-search" className="sr-only">
              Search Addis tenders, news, podcasts
            </label>
            <input
              id="read-search"
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search Addis tenders, news, podcasts..."
              className="min-h-[42px] flex-1 rounded-2xl border border-[#EAE2D7] bg-white px-4 text-xs text-[#1C1512] placeholder:text-[#9B8E85] outline-none focus:border-[#1C1512]"
            />
            <button
              type="button"
              aria-label="Search"
              className="flex h-[42px] w-[42px] shrink-0 items-center justify-center rounded-2xl bg-[#1C1512] text-white"
            >
              <Search className="h-4 w-4" />
            </button>
          </div>
        </header>

        <main className="flex-1 space-y-5 px-4">
          {/* Today's Article */}
          {featuredArticle && !search && (
            <section className="space-y-2.5">
              <div className="flex items-center justify-between">
                <h2 className="text-sm font-bold text-[#1C1512]">
                  Today&apos;s Article
                </h2>
                <button
                  type="button"
                  onClick={() => setSelectedArticle(featuredArticle)}
                  className="inline-flex items-center gap-0.5 text-xs font-medium text-[#6F635B]"
                >
                  See All <ChevronRight className="h-3.5 w-3.5" />
                </button>
              </div>

              <button
                type="button"
                onClick={() => setSelectedArticle(featuredArticle)}
                className="block w-full overflow-hidden rounded-[22px] border border-[#EAE2D7] bg-white text-left shadow-2xs"
              >
                <div className="relative h-40 w-full bg-[#EFE7DC]">
                  <Image
                    src={featuredArticle.imagePath}
                    alt={featuredArticle.title}
                    fill
                    sizes="420px"
                    className="object-cover"
                    priority
                  />
                  <div className="absolute top-3 left-3 flex items-center gap-1.5">
                    <span className="rounded-full bg-[#1C1512]/85 px-2.5 py-0.5 text-[10px] font-bold tracking-wider text-white uppercase">
                      TENDERS
                    </span>
                    {featuredArticle.closingLabel && (
                      <span className="inline-flex items-center gap-1 rounded-full bg-white px-2.5 py-0.5 text-[10px] font-bold text-[#B83A3A] shadow-xs">
                        <Clock className="h-3 w-3" />
                        {featuredArticle.closingLabel}
                      </span>
                    )}
                  </div>
                </div>

                <div className="p-3.5">
                  <div className="flex items-center gap-2 text-[11px] text-[#8D8179]">
                    <span className="rounded-md bg-[#F6EFE6] px-2 py-0.5 font-semibold text-[#1C1512]">
                      {featuredArticle.subtitle}
                    </span>
                    <span>• {featuredArticle.readMinutes} min read</span>
                  </div>
                  <h3 className="mt-2 text-[15px] leading-snug font-bold text-[#1C1512]">
                    {featuredArticle.title}
                  </h3>
                  <div className="mt-3 flex items-center justify-between border-t border-[#F3ECE2] pt-2.5 text-[11px]">
                    <span className="inline-flex items-center gap-1.5 text-[#6F635B]">
                      <Building2 className="h-3.5 w-3.5" />
                      {featuredArticle.publisher}
                    </span>
                    {featuredArticle.budgetLabel && (
                      <span className="rounded-md bg-[#F6EFE6] px-2 py-0.5 font-bold text-[#1C1512]">
                        {featuredArticle.budgetLabel}
                      </span>
                    )}
                  </div>
                </div>
              </button>
            </section>
          )}

          {/* MORNING PODCASTS & AUDIO BRIEFS */}
          {podcastArticle && podcastArticle.audioPath && (
            <section className="rounded-[22px] bg-[#1E1612] p-4 text-white shadow-md">
              <audio ref={audioRef} src={podcastArticle.audioPath} preload="metadata" />
              <div className="flex items-center justify-between text-[10px] font-bold tracking-[0.08em] text-[#CBB7AB] uppercase">
                <span className="inline-flex items-center gap-1.5">
                  <Radio className="h-3.5 w-3.5 text-[#C86D51]" />
                  MORNING PODCASTS &amp; AUDIO BRIEFS
                </span>
                <span className="rounded-full bg-white/10 px-2 py-0.5 text-white">
                  14 min
                </span>
              </div>

              <div className="mt-3 flex items-center justify-between gap-3">
                <div className="min-w-0">
                  <p className="truncate text-sm font-bold text-white">
                    {podcastArticle.audioTitle}
                  </p>
                  <p className="mt-0.5 truncate text-[11px] text-[#CBB7AB]">
                    {podcastArticle.publisher}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => void toggleAudio()}
                  aria-label={
                    isPlaying ? 'Pause audio brief' : 'Play audio brief'
                  }
                  className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-white text-[#1C1512]"
                >
                  {isPlaying ? (
                    <Pause className="h-4 w-4" />
                  ) : (
                    <Play className="h-4 w-4 translate-x-0.5" />
                  )}
                </button>
              </div>

              {/* Scrubber Bar */}
              <div className="mt-3.5 flex items-center gap-2 text-[10px] text-[#CBB7AB] tabular-nums">
                <span>{isPlaying ? 'Playing' : '02:14'}</span>
                <div className="h-1 flex-1 overflow-hidden rounded-full bg-white/20">
                  <div
                    className="h-full rounded-full bg-white transition-all"
                    style={{ width: `${audioProgress}%` }}
                  />
                </div>
                <span>{podcastArticle.audioDurationLabel}</span>
              </div>
            </section>
          )}

          {/* More Articles */}
          <section className="space-y-3">
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-bold text-[#1C1512]">More Articles</h2>
              <button
                type="button"
                onClick={() => setActiveTab('All')}
                className="inline-flex items-center gap-0.5 text-xs font-medium text-[#6F635B]"
              >
                See All <ChevronRight className="h-3.5 w-3.5" />
              </button>
            </div>

            <div className="no-scrollbar flex gap-2 overflow-x-auto pb-1">
              {FILTER_TABS.map((tab) => {
                const active = activeTab === tab;
                return (
                  <button
                    key={tab}
                    type="button"
                    onClick={() => setActiveTab(tab)}
                    className={`shrink-0 rounded-full px-3.5 py-1.5 text-xs font-semibold ${
                      active
                        ? 'bg-[#1C1512] text-white'
                        : 'border border-[#EAE2D7] bg-white text-[#6F635B]'
                    }`}
                  >
                    {tab}
                  </button>
                );
              })}
            </div>

            <div className="space-y-2.5">
              {filteredArticles.map((article) => {
                const isSaved = bookmarks.includes(article.id);
                return (
                  <div
                    key={article.id}
                    className="flex items-center justify-between gap-3 rounded-2xl border border-[#EAE2D7] bg-white p-3 shadow-2xs"
                  >
                    <button
                      type="button"
                      onClick={() => setSelectedArticle(article)}
                      className="flex min-w-0 flex-1 items-center gap-3 text-left"
                    >
                      <div className="relative h-12 w-12 shrink-0 overflow-hidden rounded-xl bg-[#F6EFE6]">
                        <Image
                          src={article.imagePath}
                          alt={article.title}
                          fill
                          sizes="48px"
                          className="object-cover"
                        />
                      </div>
                      <div className="min-w-0">
                        <p className="truncate text-xs font-bold text-[#1C1512]">
                          {article.title}
                        </p>
                        <p className="mt-0.5 text-[11px] text-[#8D8179]">
                          {article.publishedDate ?? 'Today'} • {article.readMinutes} min
                          read
                        </p>
                      </div>
                    </button>

                    <button
                      type="button"
                      onClick={() => toggleBookmark(article.id)}
                      aria-label={
                        isSaved ? 'Remove bookmark' : 'Bookmark article'
                      }
                      className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-lg ${
                        isSaved
                          ? 'bg-[#1C1512] text-white'
                          : 'bg-[#FAF7F2] text-[#8D8179]'
                      }`}
                    >
                      <Bookmark className="h-3.5 w-3.5" />
                    </button>
                  </div>
                );
              })}
            </div>
          </section>
        </main>

        <BottomNav />
      </div>
    </SessionGate>
  );
}
