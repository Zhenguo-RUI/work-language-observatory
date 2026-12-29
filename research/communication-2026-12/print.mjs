/** Render the local production build. Needs Playwright with Chromium. */
import assert from "node:assert/strict";
import path from "node:path";
import fs from "node:fs";
import { createRequire } from "node:module";

// Playwright is a local proofing tool. It is not a runtime dependency of the site.
const { chromium } = createRequire(import.meta.url)("playwright");
const output = path.resolve(process.argv[3] || path.join(import.meta.dirname, "../../public/research/communication-2026-12"));
const origin = new URL(process.argv[2] || "http://127.0.0.1:5185");
assert(["127.0.0.1", "localhost"].includes(origin.hostname));

async function edition(browser, lang) {
  const page = await browser.newPage({viewport: {width: 794, height: 1123}});
  await page.route("**/*", route => {
    const target = new URL(route.request().url());
    return target.origin === origin.origin ? route.continue() : route.abort();
  });
  await page.goto(origin.origin + "/?page=research&lang=" + lang, {waitUntil: "domcontentloaded"});
  await page.locator('[data-book="' + lang + '"] .case-notes').waitFor();
  const markup = await page.evaluate(() => ({
    styles: Array.from(document.querySelectorAll('style,link[rel="stylesheet"]'), el => el.outerHTML).join(""),
    body: document.querySelector(".book.investigation").outerHTML,
    htmlClass: document.documentElement.className,
    bodyClass: document.body.className
  }));
  const url = origin.origin + "/print-proof";
  await page.route(url, route => route.fulfill({contentType:"text/html; charset=utf-8",
    body:"<!doctype html><html><head>" + markup.styles + "</head><body>" + markup.body + "</body></html>"}));
  await page.goto(url);
  await page.evaluate(({htmlClass,bodyClass}) => {
    document.documentElement.className = htmlClass;
    document.body.className = bodyClass;
  }, markup);
  await page.addStyleTag({path: path.join(import.meta.dirname, "print.css")});
  await page.evaluate(async lang => {
    const zh = lang === "zh";
    const title = zh ? "当「沟通」成为任职要求" : "When Communication Becomes a Job Requirement";
    const org = zh ? "工作语言观察站" : "Work Language Observatory";
    const brand = zh ? "研究观察" : "Research Notes";
    const book = document.querySelector(".book.investigation").cloneNode(true);
    const viewport = document.createElement("main");
    viewport.className = "public-reader wlo-handoff current-issue";
    const content = document.createElement("div");
    content.className = "article-space";
    viewport.append(content);
    content.append(book);
    const css = [...document.body.querySelectorAll('style,link[rel="stylesheet"]')];
    document.head.append(...css);
    document.body.replaceChildren(viewport);
    document.documentElement.lang = zh ? "zh-CN" : "en";
    document.title = title + " · " + org;
    // The conditional comparison is the main figure in the print edition.
    const spans = book.querySelectorAll('[data-panel="span"]');
    if (spans.length !== 6) throw new Error("Unexpected H3 figures");
    for (const panel of spans) panel.hidden = panel.dataset.index !== "1";
    book.querySelectorAll(".chapter-list,.article-close,.switches,.note-tools,[hidden],.measure-h .slot").forEach(e=>e.remove());
    for (const d of book.querySelectorAll("details")) {
      const abstract = d.matches(".study-abstract");
      if (!abstract && !d.matches(".case-notes,.term-sensitivity,.p6 details.screen-only")) {
        d.remove();
        continue;
      }
      const block = document.createElement("div");
      block.className = "print-detail" + (abstract ? " abstract" : "");
      const heading = document.createElement("h3");
      heading.textContent = d.querySelector("summary").textContent;
      block.append(heading, ...d.querySelector(".open-note").children);
      d.replaceWith(block);
    }
    function continuation(id) {
      const from = book.querySelector(".p" + id);
      const marker = from.querySelector(".measure-h");
      if (!marker) throw new Error("Missing continuation heading in " + id);
      const next = document.createElement("section");
      next.className = "sheet continuation p" + id + "b";
      const pad = document.createElement("div");
      pad.className = "pad";
      const kicker = from.querySelector(".kicker").cloneNode(true);
      const heading = document.createElement("h2");
      heading.textContent = marker.textContent;
      pad.append(kicker, heading);
      while (marker.nextElementSibling) pad.append(marker.nextElementSibling);
      marker.remove();
      next.append(pad);
      from.after(next);
    }
    continuation(5);
    continuation(6);
    const backlink = document.createElement("div");
    backlink.className = "source-link";
    for (const [label, url] of [
      [zh ? "交互图表与补充说明" : "Interactive figures and notes", "/?page=research&lang=" + lang],
      [zh ? "数据与复算脚本" : "Data and code", "/research/communication-2026-12/data-and-code.zip"]
    ]) {
      const a = document.createElement("a");
      a.href = "https://work-language-observatory.org" + url;
      a.textContent = label;
      if (backlink.firstChild) backlink.append("　·　");
      backlink.append(a);
    }
    book.querySelector(".p8 .pad").append(backlink);
    const pages = book.querySelectorAll(".sheet");
    const num = x => String(x).padStart(2, "0");
    for (const [n, sheet] of pages.entries()) {
      const header = document.createElement("div");
      header.className = "folio";
      header.innerHTML = "<b>WLO</b><span>" + org + "</span><span>" + brand + " · 2026.12</span>";
      const foot = document.createElement("div");
      foot.className = "folio-end";
      foot.innerHTML = "<span>" + title + "</span><span>" + num(n+1) + " / " + num(pages.length) + "</span>";
      sheet.prepend(header);
      sheet.append(foot);
    }
    await Promise.all([...book.querySelectorAll("img")].map(img => {
      img.loading = "eager";
      return img.decode();
    }));
  },lang);
  await page.emulateMedia({media:"print"});
  const measurements = await page.evaluate(async() => {
    await document.fonts.ready;
    const fit = [];
    for (const sheet of document.querySelectorAll(".sheet")) {
      const pad = sheet.querySelector(".pad");
      const stop = sheet.querySelector(".folio-end").getBoundingClientRect().top - 21;
      let scale = 1.04;
      for (; scale >= 0.64; scale -= 0.005) {
        pad.style.zoom = scale.toFixed(3);
        if (pad.getBoundingClientRect().bottom <= stop) break;
      }
      const widest = [...pad.querySelectorAll("*")].filter(el => el.clientWidth > 0 &&
        el.scrollWidth > el.clientWidth + 5 && !el.closest(".slot,svg") && !el.matches(".bucket"));
      fit.push([sheet.classList[1], +scale.toFixed(3), Math.round(stop - pad.getBoundingClientRect().bottom),
        widest.map(el => el.tagName + "." + el.className).slice(0,4)]);
    }
    return fit;
  });
  console.log(lang,JSON.stringify(measurements));
  assert.equal(measurements.length,10);
  assert(measurements.every(([,scale,gap,wide])=>gap>=0 && scale>=0.72 && !wide.length),"Print layout needs review");
  await page.evaluate(()=>document.fonts.ready);
  await page.pdf({path:path.join(output,"article-"+lang+".pdf"),format:"A4",preferCSSPageSize:true,
    tagged:true,outline:true,displayHeaderFooter:false,printBackground:true});
  await page.close();
}
(async()=>{
  fs.mkdirSync(output,{recursive:true});
  const browser=await chromium.launch();
  try { for (const lang of ["zh","en"]) await edition(browser,lang); }
  finally { await browser.close(); }
})().catch(err=>{console.error(err);process.exitCode=1;});
