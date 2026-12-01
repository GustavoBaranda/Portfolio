import assert from "node:assert/strict";
import { test } from "node:test";
import { renderToStaticMarkup } from "react-dom/server";
import { readFile } from "node:fs/promises";
import AnimatedText from "../components/utils/AnimatedText";
import TransitionEffect from "../components/hero/TransitionEffect";
import TiltImage from "../components/hero/TiltImage";

test("hero text retains its original motion states", async () => {
  const html = renderToStaticMarkup(<AnimatedText text="Visible heading" as="h1" />);
  assert.match(html, /<h1\b/);
  assert.match(html, /aria-label="Visible heading"/);
  assert.doesNotMatch(html, /class="sr-only"/);
  assert.match(html, /opacity:0/);

  const animatedText = await readFile("src/components/utils/AnimatedText.tsx", "utf8");
  assert.match(animatedText, /delay: 0\.3, staggerChildren: 0\.08/);
  assert.match(animatedText, /initial: \{ opacity: 0, y: 50 \}/);
  assert.match(animatedText, /duration: 0\.9/);
});

test("opening curtain preserves its timing and uses transform-only motion", async () => {
  const curtain = renderToStaticMarkup(<TransitionEffect />);
  assert.equal([...curtain.matchAll(/class="absolute inset-0 w-screen origin-left/g)].length, 3);
  assert.match(curtain, /bg-\[#4f46e5\]/);
  assert.match(curtain, /bg-white/);
  assert.match(curtain, /bg-\[#0f172a\]/);
  assert.equal([...curtain.matchAll(/transform:scaleX\(1\) translateX\(0%\)/g)].length, 3);

  const transition = await readFile("src/components/hero/TransitionEffect.tsx", "utf8");
  assert.match(transition, /delay: 0\.2/);
  assert.match(transition, /delay: 0\.4/);
  assert.match(transition, /duration: 0\.8/);
  assert.match(transition, /ease: "easeInOut"/);
  assert.doesNotMatch(transition, /var\(--(?:accent|surface|text)\)/);
  assert.match(transition, /initial=\{\{ x: "0%", scaleX: 1 \}\}/);
  assert.match(transition, /animate=\{\{ x: "-100%", scaleX: 0 \}\}/);
  assert.match(transition, /`scaleX\(\$\{scaleX \?\? 1\}\) translateX\(\$\{x \?\? "0%"\}\)`/);
  assert.doesNotMatch(transition, /\bwidth\s*:/);
  assert.match(transition, /useSyncExternalStore\(subscribeMotion, getReducedMotion, \(\) => false\)/);
  assert.doesNotMatch(transition, /useReducedMotion/);
  assert.match(transition, /if \(reducedMotion\) return null/);
});

test("animated paragraphs expose one valid accessible text alternative", () => {
  const html = renderToStaticMarkup(<AnimatedText text="Accessible animated paragraph" as="p" />);
  const paragraph = html.match(/<p\b[^>]*>([\s\S]*?)<\/p>/)?.[0] ?? "";

  assert.ok(paragraph);
  assert.doesNotMatch(paragraph, /aria-label=/);
  assert.match(paragraph, /<span class="sr-only">Accessible animated paragraph<\/span>/);
  assert.equal([...paragraph.matchAll(/aria-hidden="true"/g)].length, 3);
});

test("logo restores its continuous four-second float for regular motion", async () => {
  const source = await readFile("src/components/hero/TiltImage.tsx", "utf8");
  const html = renderToStaticMarkup(<TiltImage />);
  assert.match(source, /animate=\{\{ y: reducedMotion \? 0 : \[0, -12, 0\] \}\}/);
  assert.match(source, /duration: 4/);
  assert.match(source, /repeat: reducedMotion \? 0 : Infinity/);
  assert.ok(source.includes("whileHover={reducedMotion ? undefined : { scale: 1.05 }}"));
  assert.ok(source.includes("whileTap={reducedMotion ? undefined : { scale: 0.98 }}"));
  assert.match(source, /onTouchMove=\{handleTouchMove\}/);
  assert.match(source, /onTouchEnd=\{resetTilt\}/);
  assert.match(source, /touchAction: reducedMotion \? 'auto' : 'none'/);
  assert.doesNotMatch(html, /tabindex="0"/i);
  assert.match(html, /tabindex="-1"/i);
});
