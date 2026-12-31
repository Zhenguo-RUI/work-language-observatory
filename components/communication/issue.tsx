"use client";

import {useEffect, useLayoutEffect, useRef, useState, type MouseEvent} from "react";
import {Menu, X} from "lucide-react";
import {previousIssue} from "@/lib/communication-issue";
import type {Choice, Language} from "./edition";
import * as Chinese from "./zh";
import * as English from "./en";

function chapterHash() {
  // The reader footer and older citations use this stable methods anchor.
  if (location.hash === "#research-methods") return 3;
  const match = /^#(?:en|zh)-([1-8])$/.exec(location.hash);
  return match ? Number(match[1]) : null;
}

function visibleChapter(sheets: HTMLElement[]) {
  if (window.scrollY + window.innerHeight >= document.documentElement.scrollHeight - 3) {
    return sheets.length;
  }
  const line = Math.max(150, window.innerHeight * 0.32);
  return Math.max(1, sheets.filter(sheet => sheet.getBoundingClientRect().top < line).length);
}

export default function CommunicationIssue({lang}: {lang: Language}) {
  const zh = lang === "zh";
  const {chapters, Chapters} = zh ? Chinese : English;
  const article = useRef<HTMLElement>(null);
  const directory = useRef<HTMLDialogElement>(null);
  const lastLanguage = useRef(lang);
  const activeChapter = useRef(1);
  const opened = useRef<number[]>([]);
  const [active, setActive] = useState(1);
  const [choice, setChoice] = useState<Choice>({subset: 0, setting: 0, span: 0});
  const label = zh ? "文章目录" : "Contents";

  useLayoutEffect(() => {
    const node = article.current;
    if (!node) return;
    const sheets = Array.from(node.querySelectorAll<HTMLElement>(".sheet"));
    const notes = Array.from(node.querySelectorAll<HTMLDetailsElement>("details"));
    const changingLanguage = lastLanguage.current !== lang;
    lastLanguage.current = lang;
    if (changingLanguage) {
      notes.forEach((note, i) => { note.open = opened.current.includes(i); });
    }

    function reveal(number: number | null) {
      if (!number || !sheets[number - 1]) return;
      const anchor = "#" + sheets[number - 1].id;
      if (location.hash !== anchor && (location.hash !== "#research-methods" || number !== 3)) {
        history.replaceState(history.state, "", anchor);
      }
      if (number === 1) window.scrollTo({top: 0, behavior: "instant"});
      else sheets[number - 1].scrollIntoView({block: "start", behavior: "instant"});
    }

    // A language switch follows the chapter being read, even after a manual scroll.
    const destination = changingLanguage ? activeChapter.current : chapterHash();
    if (destination && (location.hash || destination > 1)) reveal(destination);
    const anchoredAt = window.scrollY;
    let frame = 0;
    let mounted = true;
    function sync() {
      frame = 0;
      const number = visibleChapter(sheets);
      activeChapter.current = number;
      setActive(number);
    }
    function schedule() {
      if (!frame) frame = requestAnimationFrame(sync);
    }
    function followHash() {
      reveal(chapterHash());
      schedule();
    }
    const sizes = new ResizeObserver(schedule);
    sizes.observe(node);
    window.addEventListener("scroll", schedule, {passive: true});
    window.addEventListener("resize", schedule);
    window.addEventListener("hashchange", followHash);
    schedule();
    void document.fonts.ready.then(() => {
      if (!mounted) return;
      if (destination && destination > 1 && Math.abs(window.scrollY - anchoredAt) < 3) reveal(destination);
      schedule();
    });
    return () => {
      mounted = false;
      opened.current = notes.flatMap((note, i) => note.open ? [i] : []);
      cancelAnimationFrame(frame);
      sizes.disconnect();
      window.removeEventListener("scroll", schedule);
      window.removeEventListener("resize", schedule);
      window.removeEventListener("hashchange", followHash);
    };
  }, [lang]);

  useEffect(() => {
    const expanded = new Set<HTMLDetailsElement>();
    function beforePrint() {
      article.current?.querySelectorAll("details:not([open])").forEach(detail => {
        if (detail instanceof HTMLDetailsElement) {
          expanded.add(detail);
          detail.open = true;
        }
      });
    }
    function afterPrint() {
      expanded.forEach(detail => { detail.open = false; });
      expanded.clear();
    }
    window.addEventListener("beforeprint", beforePrint);
    window.addEventListener("afterprint", afterPrint);
    return () => {
      window.removeEventListener("beforeprint", beforePrint);
      window.removeEventListener("afterprint", afterPrint);
    };
  }, []);

  function jump(event: MouseEvent<HTMLAnchorElement>) {
    if (event.altKey || event.ctrlKey || event.metaKey || event.shiftKey || event.button !== 0) return;
    const hash = event.currentTarget.hash;
    const target = document.getElementById(hash.slice(1));
    if (!target) return;
    event.preventDefault();
    directory.current?.close();
    history.replaceState(history.state, "", hash);
    target.focus({preventScroll: true});
    if (hash === `#${lang}-1`) window.scrollTo({top: 0, behavior: "instant"});
    else target.scrollIntoView({block:"start",behavior:"instant"});
  }

  const links = chapters.map((name, index) => (
    <a key={index} href={`#${lang}-${index + 1}`} onClick={jump}
       aria-current={active === index + 1 ? "location" : undefined}>
      <svg aria-hidden="true" width="27" height="13.5" viewBox="0 0 32 16" className="pencil">
        <path d="M2 7Q14 10 28 8M22 2L29 8L21 14" stroke="currentColor" strokeWidth="2" strokeLinecap="round" fill="none"/>
      </svg>
      <b>{String(index + 1).padStart(2, "0")}</b><span>{name}</span>
    </a>
  ));

  return (
    <div className="article-space">
      <div className="issue-strip">
        <span>{zh ? "研究观察　·　2026 年 12 月" : "Research Notes · Dec 2026"}</span>
        <button className="chapter-trigger" type="button" aria-haspopup="dialog"
                onClick={() => directory.current?.showModal()}>
          {zh ? "目录" : "Contents"} <Menu aria-hidden="true" size={18}/>
        </button>
        <a className="older-issue" href={`/?page=research&lang=${lang}&issue=${previousIssue}`}>
          {zh ? "上一期" : "Previous issue"} ↗
        </a>
      </div>
      <article className="book investigation" lang={zh ? "zh-CN" : "en"}
               data-book={lang} ref={article} aria-labelledby={`h${lang}-1`}>
        <nav className="chapter-list" aria-label={label}>{links}</nav>
        <div className="chapter-body">
          <Chapters choice={choice} select={(group, index) => setChoice(old => ({...old, [group]: index}))}/>
        </div>
      </article>
      <dialog ref={directory} className="chapter-dialog" aria-label={label}
              onClick={event => {if (event.target === event.currentTarget) directory.current?.close();}}>
        <div>
          <div className="directory-header">
            <strong>{label}</strong>
            <button type="button" aria-label={zh ? "关闭目录" : "Close contents"} onClick={() => directory.current?.close()}>
              <X size={21} aria-hidden="true"/>
            </button>
          </div>
          <nav aria-label={label}>{links}</nav>
          <a className="older-issue" href={`/?page=research&lang=${lang}&issue=${previousIssue}`}>
            {zh ? "上一期" : "Previous issue"} ↗
          </a>
        </div>
      </dialog>
    </div>
  );
}
