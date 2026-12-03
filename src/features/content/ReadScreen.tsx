'use client';

import Image from 'next/image';
import {
  ArrowLeft,
  Bookmark,
  ChevronRight,
  Clock,
  Headphones,
  Pause,
  Play,
  Search,
} from 'lucide-react';
import { useEffect, useMemo, useRef, useState } from 'react';
import { BottomNav } from '@/components/navigation/BottomNav';
import { SessionGate } from '@/components/sessions/SessionGate';
import { useCafeStore } from '@/store/cafe-store';
import { EditorialArticle } from '@/types/domain';

const FILTER_TABS = ['All', 'Roastery', 'Culture', 'Gazette'] as const;

export function ReadScreen() {
  const session = useCafeStore((s) => s.session);
  const articles = useCafeStore((s) => s.articles);

  const [search, setSearch] = useState('');
  const [activeTab, setActiveTab] = useState<string>('All');
  const [bookmarks, setBookmarks] = useState<string[]>([]);
  const [selectedArticle, setSelectedArticle] =
    useState<EditorialArticle | null>(null);
  const [isPlaying, setIsPlaying] = useState(false);
  const audioRef = useRef<HTMLAudioElement | null>(null);

  const featuredArticle = articles[0];
  const audioArticle = articles.find((a) => a.hasAudio && a.audioPath);

  useEffect(() => {
    const audio = audioRef.current;
    if (!audio) return;
    const onEnded = () => setIsPlaying(false);
    audio.addEventListener('ended', onEnded);
    return () => {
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
      const matchesTab =
        activeTab === 'All' ||
        a.categoryBadge.toLowerCase().includes(activeTab.toLowerCase());
      const matchesQuery =
        !q ||
        a.title.toLowerCase().includes(q) ||
        a.summary.toLowerCase().includes(q);
      return matchesTab && matchesQuery;
    });
  }, [articles, activeTab, search]);

  if (selectedArticle) {
    return (
      <SessionGate>
        <div className="flex min-h-[100dvh] flex-col bg-[#FAF7F2] pb-28">
          <header className="sticky top-0 z-20 flex items-center justify-between bg-[#FAF7F2]/95 px-4 py-3 backdrop-blur-md">
            <button
              type="button"
              onClick={() => setSelectedArticle(null)}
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
                  ? 'bg-[#1C1512] text-white'
                  : 'border border-[#EAE2D7] bg-white text-[#1C1512]'
              }`}
            >
              <Bookmark className="h-4 w-4" />
            </button>
          </header>

          <main className="space-y-4 px-4 pt-1">
            <div className="relative h-52 w-full overflow-hidden rounded-[22px] bg-[#F6EFE6]">
              <Image
                src={selectedArticle.imagePath}
                alt={selectedArticle.title}
                fill
                sizes="420px"
                className="object-cover"
              />
            </div>

            <div className="flex items-center gap-2 text-xs text-[#6F635B]">
              <Clock className="h-3.5 w-3.5" />
              <span>{selectedArticle.readMinutes} min read</span>
              <span>•</span>
              <span>{selectedArticle.subtitle}</span>
            </div>

            <span className="inline-block rounded-full bg-[#EAF4EE] px-3 py-1 text-[10px] font-bold tracking-wider text-[#256D47] uppercase">
              {selectedArticle.categoryBadge}
            </span>

            <h1 className="font-serif-editorial text-2xl leading-tight font-semibold text-[#1C1512]">
              {selectedArticle.title}
            </h1>

            <p className="text-sm leading-relaxed text-[#6F635B]">
              {selectedArticle.summary}
            </p>

            <div className="space-y-3 border-t border-[#EAE2D7] pt-4 text-sm leading-relaxed text-[#2D2420]">
              {selectedArticle.body.map((p, idx) => (
                <p key={idx}>{p}</p>
              ))}
            </div>

            <div className="rounded-2xl border border-[#EAE2D7] bg-white p-3.5 text-xs text-[#6F635B]">
              <strong className="text-[#1C1512]">
                Buna Reading Lounge • Table {session.tableNumber} Active
              </strong>{' '}
              — Complimentary Gazette Access
            </div>
          </main>

          <BottomNav />
        </div>
      </SessionGate>
    );
  }

  return (
    <SessionGate>
      <div className="flex min-h-[100dvh] flex-col bg-[#FAF7F2] pb-28">
        <header className="px-4 pt-5 pb-3 safe-pt">
          <p className="text-[10px] font-bold tracking-[0.14em] text-[#8D8179] uppercase">
            TABLE {session.tableNumber} • {session.branchName.toUpperCase()} ROASTERY
          </p>
          <h1 className="mt-1 text-[24px] leading-tight font-bold tracking-tight text-[#1C1512]">
            Explore Today&apos;s
            <br />
            Gazettes &amp; Addis Briefs
          </h1>

          {/* Search Bar matching Explore Page screenshot */}
          <div className="mt-3.5 flex items-center gap-2">
            <label htmlFor="read-search" className="sr-only">
              Search stories and audio briefs
            </label>
            <input
              id="read-search"
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search coffee dispatches, culture, audio..."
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
          {/* Today's Featured Article */}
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
                  Read <ChevronRight className="h-3.5 w-3.5" />
                </button>
              </div>

              <button
                type="button"
                onClick={() => setSelectedArticle(featuredArticle)}
                className="block w-full overflow-hidden rounded-[22px] border border-[#EAE2D7] bg-white text-left shadow-2xs"
              >
                <div className="relative h-40 w-full bg-[#F6EFE6]">
                  <Image
                    src={featuredArticle.imagePath}
                    alt={featuredArticle.title}
                    fill
                    sizes="420px"
                    className="object-cover"
                  />
                  <div className="absolute top-3 left-3 flex gap-1.5">
                    <span className="rounded-full bg-[#1C1512]/85 px-2.5 py-0.5 text-[10px] font-bold text-white uppercase">
                      {featuredArticle.categoryBadge}
                    </span>
                  </div>
                </div>

                <div className="p-3.5">
                  <div className="flex items-center gap-2 text-[11px] text-[#8D8179]">
                    <span className="rounded-md bg-[#F6EFE6] px-2 py-0.5 font-semibold text-[#1C1512]">
                      Single Origin
                    </span>
                    <span>• {featuredArticle.readMinutes} min read</span>
                  </div>
                  <h3 className="mt-2 text-sm leading-snug font-bold text-[#1C1512]">
                    {featuredArticle.title}
                  </h3>
                  <p className="mt-1 text-xs text-[#6F635B]">
                    {featuredArticle.subtitle}
                  </p>
                </div>
              </button>
            </section>
          )}

          {/* Dark Espresso Audio Brief Card */}
          {audioArticle && audioArticle.audioPath && (
            <section className="rounded-[22px] bg-[#1E1612] p-4 text-white shadow-md">
              <audio ref={audioRef} src={audioArticle.audioPath} preload="metadata" />
              <div className="flex items-center justify-between text-[10px] font-bold tracking-[0.1em] text-[#CBB7AB] uppercase">
                <span className="inline-flex items-center gap-1.5">
                  <Headphones className="h-3.5 w-3.5 text-[#C86D51]" />
                  MORNING ROASTERY AUDIO BRIEF
                </span>
                <span className="rounded-full bg-white/10 px-2 py-0.5 text-white">
                  {audioArticle.audioDurationLabel}
                </span>
              </div>

              <div className="mt-3 flex items-center justify-between gap-3">
                <div className="min-w-0">
                  <p className="truncate text-sm font-bold text-white">
                    {audioArticle.title}
                  </p>
                  <p className="mt-0.5 text-[11px] text-[#CBB7AB]">
                    Buna House Soundscape • {isPlaying ? 'Playing' : 'Ready'}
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
            </section>
          )}

          {/* More Articles */}
          <section className="space-y-3">
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-bold text-[#1C1512]">More Articles</h2>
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
                          {article.categoryBadge} • {article.readMinutes} min read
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
