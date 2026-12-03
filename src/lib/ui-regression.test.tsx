import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { test } from "node:test";
import { readFile } from "node:fs/promises";
import ts from "typescript";
import { renderToStaticMarkup } from "react-dom/server";
import { createElement, createRef, type ComponentType } from "react";
import * as Lucide from "lucide-react";
import type { LucideProps } from "lucide-react";
import ExperienceCard from "../components/about/ExperienceCard";
import ExperienceSection, { nextExpandedExperienceId } from "../components/about/ExperienceSection";
import EducationCard from "../components/about/EducationCard";
import EducationSection, { sortEducationByPeriod } from "../components/about/EducationSection";
import ProjectsGrid, {
  filterProjects,
  getProjectRowBlockMinHeights,
  groupProjectsIntoRows,
  shouldEqualizeProjectRow,
  sortProjectsByPriority,
  updateExpandedProjectIds,
} from "../components/projects/ProjectsGrid";
import Menu from "../components/header/Menu";
import BurgerMenuMobile from "../components/header/BurgerMenuMobile";
import ThemeToggle from "../components/common/ThemeToggle";
import BackToTopButton, {
  BackToTopControl,
  returnToPageTop,
  shouldShowBackToTop,
} from "../components/common/BackToTopButton";
import HeroBio from "../components/about/HeroBio";
import ProjectCard, {
  PROJECT_CARD_BLOCKS,
  splitProjectSolution,
} from "../components/projects/ProjectCard";
import { FillButton } from "../components/hero/fill-button";
import { EDUCATION, EXPERIENCES } from "../data/aboutData";
import { getProjects, PROJECTS } from "../data/projectsData";
import { closeNavigationDialogAfterExit } from "./navigation-dialog";
import {
  createHomeMetadata,
  createRootMetadata,
  CANONICAL_URL_BY_LOCALE,
  LANGUAGE_ALTERNATES,
  resolveSiteUrl,
  SITE_CONFIG,
} from "../config/site";
import { createPortfolioStructuredData, serializeJsonLd } from "./structured-data";
import robots from "../app/robots";
import sitemap from "../app/sitemap";
import PortfolioPage from "../components/PortfolioPage";
import {
  BookOpen as LegacyBookOpen,
  Calendar as LegacyCalendar,
  CheckCircle2 as LegacyCheckCircle2,
  Github as LegacyGithub,
  Linkedin as LegacyLinkedin,
} from "../components/common/icons/legacyLucideIcons";

const svgChildren = (markup: string) => markup.slice(markup.indexOf(">") + 1, markup.lastIndexOf("</svg>"));

test("legacy Lucide icons preserve the exact 0.563.0 SVG output", () => {
  // Expected SVGs are from the published lucide-react@0.563.0 package.
  const reference = [
    [
      LegacyGithub,
      "github",
      '<path d="M15 22v-4a4.8 4.8 0 0 0-1-3.5c3 0 6-2 6-5.5.08-1.25-.27-2.48-1-3.5.28-1.15.28-2.35 0-3.5 0 0-1 0-3 1.5-2.64-.5-5.36-.5-8 0C6 2 5 2 5 2c-.3 1.15-.3 2.35 0 3.5A5.403 5.403 0 0 0 4 9c0 3.5 3 5.5 6 5.5-.39.49-.68 1.05-.85 1.65-.17.6-.22 1.23-.15 1.85v4"></path><path d="M9 18c-4.51 2-5-2-7-2"></path>',
    ],
    [
      LegacyLinkedin,
      "linkedin",
      '<path d="M16 8a6 6 0 0 1 6 6v7h-4v-7a2 2 0 0 0-2-2 2 2 0 0 0-2 2v7h-4v-7a6 6 0 0 1 6-6z"></path><rect width="4" height="12" x="2" y="9"></rect><circle cx="4" cy="4" r="2"></circle>',
    ],
    [
      LegacyCalendar,
      "calendar",
      '<path d="M8 2v4"></path><path d="M16 2v4"></path><rect width="18" height="18" x="3" y="4" rx="2"></rect><path d="M3 10h18"></path>',
    ],
    [
      LegacyBookOpen,
      "book-open",
      '<path d="M12 7v14"></path><path d="M3 18a1 1 0 0 1-1-1V4a1 1 0 0 1 1-1h5a4 4 0 0 1 4 4 4 4 0 0 1 4-4h5a1 1 0 0 1 1 1v13a1 1 0 0 1-1 1h-6a3 3 0 0 0-3 3 3 3 0 0 0-3-3z"></path>',
    ],
    [
      LegacyCheckCircle2,
      "circle-check",
      '<circle cx="12" cy="12" r="10"></circle><path d="m9 12 2 2 4-4"></path>',
    ],
  ] as const;

  for (const [Icon, iconName, expectedChildren] of reference) {
    const expectedMarkup =
      `<svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" class="lucide lucide-${iconName}" aria-hidden="true">` +
      `${expectedChildren}</svg>`;
    assert.equal(renderToStaticMarkup(<Icon />), expectedMarkup, iconName);
  }
});

test("legacy Lucide icons retain dynamic SVG props, accessibility and ref compatibility", () => {
  const icons = [
    [LegacyGithub, "github"],
    [LegacyLinkedin, "linkedin"],
    [LegacyCalendar, "calendar"],
    [LegacyBookOpen, "book-open"],
    [LegacyCheckCircle2, "circle-check"],
  ] as const;

  for (const [Icon, iconName] of icons) {
    const ref = createRef<SVGSVGElement>();
    const props = {
      ref,
      size: 19,
      strokeWidth: 1.75,
      className: "project-icon group-hover:translate-x-0.5",
      "aria-label": "Icon label",
      "aria-hidden": false,
      "data-state": "active",
    };
    const markup = renderToStaticMarkup(createElement(Icon, props));

    assert.equal(Icon.$$typeof, Symbol.for("react.forward_ref"));
    assert.equal(
      markup,
      `<svg xmlns="http://www.w3.org/2000/svg" width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" class="lucide lucide-${iconName} project-icon group-hover:translate-x-0.5" aria-label="Icon label" aria-hidden="false" data-state="active">${svgChildren(markup)}</svg>`,
      iconName,
    );
    assert.match(markup, /aria-label="Icon label" aria-hidden="false"/);
  }
});

test("all remaining portfolio Lucide imports resolve and preserve the shared SVG contract", () => {
  // Hashes of the exact SVG child markup rendered by lucide-react@0.563.0.
  const expectedGeometryHashes = {
    AlertCircle: "c110e8f0700ec5788a10b9df1633fa224ba96180178dfe4141e1aad81365ee9e",
    AlertTriangle: "3bf23cf857ec76b3ffe0545be1c989cc13d61e99966a2cf379129c5c05243012",
    ArrowRight: "535c8f17741b05f0be2bf7438d7f6826d7eb73acd5d6ca693f6a0636d33de177",
    ArrowUp: "b9dc35322a085c07775b2daf151a6579cbe554d5fb92ed596c10c104ed6b4479",
    ArrowUpRight: "c758f489ae1895c9f1a6bc5a53ccb56c30018ad8f68f228d28e382292b12f971",
    BriefcaseBusiness: "56c65e90943353d47dedd1ea20d85f22185ab56b4f8947672caeb6b10c9c7a07",
    ChevronDown: "f1ea3f8677ee33efc7ba02f8257e2a64c2616770a1cdbfaa329ad13a2f7099fe",
    ChevronUp: "3437af391914f56cf5c65a99d855c503942ac7311715a66fb6c496a3b6001e6e",
    ExternalLink: "28c1d2b7aeee58b10ef27917a4dff1b604060277790c35e773088f56d78cc1bc",
    FolderOpen: "abccfa1772fa3ea8d3030ef68df3a4263e80aad050f9c14e93369968491e4c09",
    FolderSearch: "40ed0c2c8150d55c2cfec722fba2694fc830053d4c6b5509d2f20836da556fb4",
    GitCommitHorizontal: "f86a19bbb2b1dc0df031a7c5e3f49fc6cacd1aa544fd019602bf34ff1f584329",
    GitPullRequest: "3c1c6d690f7cc9b3ac065120163130434f52c10a578c3a9dc01f69f2bbc72a9d",
    Handshake: "88ae280ce27c40c2e469c3a95d7c0ab0027db6087429eed98681fc600447a45d",
    Heart: "3bbf5e3ec3f3abeff71989345a667271034b578182fbbbf29ea1f2b96cc5867e",
    Home: "644f874439a5e776b27e532bfebcf08b42f70af2509d232918c1cd323bd934e3",
    Layers: "c15c963087197255a4f52d2acd1370b97e31c56775be1afd311090680532f340",
    Lightbulb: "fd2adeef3fdda4cde6514cd024f6d0ac33bb1efd5d610730a23e96e466261aa2",
    Loader2: "179910449639f65dd1c191209d21364df866f43358c13ef6aacb66988997de46",
    Lock: "4a0df730a24c7900fb04d823b2b77a442c47cd0aecf39825650b0837c82e3318",
    Mail: "b5dca6b85482fb8ef51694575185de565d424e74a4a23e63f6beee1774805fcd",
    MapPin: "02f0fa228182eaa0180e850766d467acdbcf53bcb29c2999c103b9020c4bf1a8",
    Package: "1c5401b2bf00ffa56998ce5a05145e9003bddffe68bbcdd65d00934cabbb036f",
    RefreshCw: "f7a782ea767b0524449d1eaa4080c3e48819b5d8845d47f2ae63c9f889a057f4",
    RotateCcw: "6963dbb282afc49c86dca64053f2a6e49caead8f0e325d0aea8c888b2116be78",
    Send: "2699e50167591ecf6d9a2df1945717a58f81d3917ba4ca02239867e6bdb66da1",
    Tag: "9a3663fddf51283ecaab7dad0c410fac743b5cae42a2ba0e8f301c49a995dc8b",
    Target: "beb44a7ba5ebc381641c84b0258bd56c53e3ff5f89c12f30eb297345f4922691",
    UserRound: "a927d3759dcd806293315b8b1d3c0c4ceec141ee5a472305ab768d7e720bfb41",
    Wrench: "a35a62e3eba8c6aaad37f6472bfa8f851182623aba4ceb6451d04718b40f67d9",
    X: "b4089f141b16968248747f6858a660ed3dcf46eabe74e26aa79f1b3c8b0bced5",
  } as const;
  const iconNames = [
    "AlertCircle", "AlertTriangle", "ArrowRight", "ArrowUp", "ArrowUpRight",
    "BriefcaseBusiness", "ChevronDown", "ChevronUp", "ExternalLink", "FolderOpen",
    "FolderSearch", "GitCommitHorizontal", "GitPullRequest", "Handshake", "Heart",
    "Home", "Layers", "Lightbulb", "Loader2", "Lock", "Mail", "MapPin", "Package",
    "RefreshCw", "RotateCcw", "Send", "Tag", "Target", "UserRound", "Wrench", "X",
  ] as const;

  for (const iconName of iconNames) {
    const Icon = Lucide[iconName] as ComponentType<LucideProps>;
    assert.ok(Icon, `${iconName} must remain exported by lucide-react`);
    const markup = renderToStaticMarkup(createElement(Icon, { size: 17, className: "probe" }));
    assert.match(markup, /^<svg /, `${iconName} must render an SVG`);
    assert.match(markup, /viewBox="0 0 24 24"/);
    assert.match(markup, /stroke="currentColor"/);
    assert.match(markup, /stroke-linecap="round" stroke-linejoin="round"/);
    assert.match(markup, /class="lucide [^"]+ probe"/);
    assert.equal(
      createHash("sha256").update(svgChildren(markup)).digest("hex"),
      expectedGeometryHashes[iconName],
      `${iconName} geometry must match lucide-react@0.563.0`,
    );
  }
});

test("Lucide alias metadata keeps all prior CSS class tokens", () => {
  const expectedClasses = {
    AlertCircle: "lucide lucide-circle-exclamation-point lucide-alert-circle lucide-circle-alert",
    AlertTriangle: "lucide lucide-triangle-exclamation-point lucide-alert-triangle lucide-triangle-alert",
    GitCommitHorizontal: "lucide lucide-git-commit-horizontal lucide-git-commit",
    Home: "lucide lucide-house lucide-home",
    Layers: "lucide lucide-layers lucide-layers-3",
    Loader2: "lucide lucide-loader-circle lucide-loader-2",
    UserRound: "lucide lucide-user-round lucide-user-2",
  } as const;

  for (const [iconName, expectedClass] of Object.entries(expectedClasses)) {
    const Icon = Lucide[iconName as keyof typeof expectedClasses] as ComponentType<LucideProps>;
    const markup = renderToStaticMarkup(createElement(Icon));
    assert.equal(markup.match(/class="([^"]+)"/)?.[1], expectedClass, iconName);
  }
});

test("Lucide aliases changed in 1.84.0 retain their 0.563.0 geometry", () => {
  const referenceGeometry = {
    AlertCircle: '<circle cx="12" cy="12" r="10"></circle><line x1="12" x2="12" y1="8" y2="12"></line><line x1="12" x2="12.01" y1="16" y2="16"></line>',
    AlertTriangle: '<path d="m21.73 18-8-14a2 2 0 0 0-3.48 0l-8 14A2 2 0 0 0 4 21h16a2 2 0 0 0 1.73-3"></path><path d="M12 9v4"></path><path d="M12 17h.01"></path>',
    GitCommitHorizontal: '<circle cx="12" cy="12" r="3"></circle><line x1="3" x2="9" y1="12" y2="12"></line><line x1="15" x2="21" y1="12" y2="12"></line>',
    Home: '<path d="M15 21v-8a1 1 0 0 0-1-1h-4a1 1 0 0 0-1 1v8"></path><path d="M3 10a2 2 0 0 1 .709-1.528l7-6a2 2 0 0 1 2.582 0l7 6A2 2 0 0 1 21 10v9a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"></path>',
    Layers: '<path d="M12.83 2.18a2 2 0 0 0-1.66 0L2.6 6.08a1 1 0 0 0 0 1.83l8.58 3.91a2 2 0 0 0 1.66 0l8.58-3.9a1 1 0 0 0 0-1.83z"></path><path d="M2 12a1 1 0 0 0 .58.91l8.6 3.91a2 2 0 0 0 1.65 0l8.58-3.9A1 1 0 0 0 22 12"></path><path d="M2 17a1 1 0 0 0 .58.91l8.6 3.91a2 2 0 0 0 1.65 0l8.58-3.9A1 1 0 0 0 22 17"></path>',
    Loader2: '<path d="M21 12a9 9 0 1 1-6.219-8.56"></path>',
    UserRound: '<circle cx="12" cy="8" r="5"></circle><path d="M20 21a8 8 0 0 0-16 0"></path>',
  } as const;

  for (const [iconName, expectedChildren] of Object.entries(referenceGeometry)) {
    const Icon = Lucide[iconName as keyof typeof referenceGeometry] as ComponentType<LucideProps>;
    assert.equal(svgChildren(renderToStaticMarkup(createElement(Icon))), expectedChildren, iconName);
  }
});

test("back-to-top control appears after one viewport and preserves native keyboard behavior", async () => {
  assert.equal(shouldShowBackToTop(0, 800), false);
  assert.equal(shouldShowBackToTop(799, 800), false);
  assert.equal(shouldShowBackToTop(800, 800), true);
  assert.equal(shouldShowBackToTop(1600, 800), true);
  assert.equal(shouldShowBackToTop(100, 0), false);

  assert.equal(renderToStaticMarkup(<BackToTopControl visible={false} onActivate={() => {}} />), "");
  const control = renderToStaticMarkup(
    <BackToTopControl visible onActivate={() => {}} />,
  );
  assert.match(control, /<button[^>]+type="button"/);
  assert.match(control, /aria-label="Volver arriba"/);
  assert.match(control, /h-11 w-11 min-h-11 min-w-11/);
  assert.match(control, /right-4 sm:right-6 z-40/);
  assert.match(control, /focus-visible:ring-2/);
  assert.match(control, /<svg[^>]+aria-hidden="true"/);
  const liftedControl = renderToStaticMarkup(
    <BackToTopControl visible liftedAboveFooter onActivate={() => {}} />,
  );
  assert.match(liftedControl, /bottom-\[calc\(8rem\+env\(safe-area-inset-bottom\)\)\]/);
  assert.match(liftedControl, /sm:bottom-\[calc\(5\.5rem\+env\(safe-area-inset-bottom\)\)\]/);

  const source = await readFile("src/components/common/BackToTopButton.tsx", "utf8");
  assert.match(source, /addEventListener\("scroll", updateVisibility, \{ passive: true \}\)/);
  assert.match(source, /removeEventListener\("scroll", updateVisibility\)/);
  assert.match(source, /observer\.disconnect\(\)/);
  assert.match(source, /bottom-\[calc\(8rem\+env\(safe-area-inset-bottom\)\)\]/);
  assert.doesNotMatch(source, /onKeyDown/);

  const layout = await readFile("src/app/[[...locale]]/layout.tsx", "utf8");
  assert.match(layout, /<Footer \/>\s*<BackToTopButton \/>/);
  assert.equal(renderToStaticMarkup(<BackToTopButton />), "");
});

test("back-to-top activation scrolls with the user motion preference and restores focus", () => {
  for (const [reducedMotion, expectedBehavior] of [[false, "smooth"], [true, "auto"]] as const) {
    let scrollOptions: ScrollToOptions | undefined;
    let focusOptions: FocusOptions | undefined;
    returnToPageTop(
      {
        matchMedia: () => ({ matches: reducedMotion }),
        scrollTo: (options) => { scrollOptions = options; },
      },
      {
        focus: (options) => { focusOptions = options; },
      },
    );
    assert.deepEqual(scrollOptions, { top: 0, behavior: expectedBehavior });
    assert.deepEqual(focusOptions, { preventScroll: true });
  }
});

test("home metadata uses the centralized professional identity", async () => {
  const root = JSON.parse(JSON.stringify(createRootMetadata())) as {
    metadataBase: string;
    title: { default: string; template: string };
  };
  const effective = JSON.parse(JSON.stringify(createHomeMetadata())) as {
    title: { absolute: string };
    description: string;
    alternates: { canonical: string; languages: Record<string, string> };
    openGraph: {
      title: string;
      description: string;
      url: string;
      locale: string;
      alternateLocale: string[];
      images: Array<{ url: string; width: number; height: number; alt: string; type: string }>;
    };
    twitter: {
      card: string;
      title: string;
      description: string;
      images: Array<{ url: string; width: number; height: number; alt: string }>;
    };
  };

  assert.deepEqual(root.title, {
    default: "Gustavo Baranda | Full Stack Python Developer",
    template: "%s | Gustavo Baranda",
  });
  assert.equal(root.metadataBase, new URL(SITE_CONFIG.url).href);
  assert.deepEqual(effective.title, {
    absolute: "Gustavo Baranda | Full Stack Python Developer",
  });
  assert.equal(
    effective.description,
    "Full Stack Python Developer especializado en backend con Django y SQL Server. Desarrollo aplicaciones empresariales, integraciones y proyectos open source.",
  );
  assert.equal(effective.alternates.canonical, CANONICAL_URL_BY_LOCALE["es-AR"]);
  assert.deepEqual(effective.alternates.languages, LANGUAGE_ALTERNATES);
  assert.equal(effective.openGraph.title, effective.title.absolute);
  assert.equal(effective.twitter.title, effective.title.absolute);
  assert.equal(effective.openGraph.description, SITE_CONFIG.socialDescription);
  assert.equal(effective.twitter.description, SITE_CONFIG.socialDescription);
  assert.equal(effective.openGraph.url, CANONICAL_URL_BY_LOCALE["es-AR"]);
  assert.equal(effective.openGraph.locale, "es_AR");
  assert.deepEqual(effective.openGraph.alternateLocale, ["en_US"]);
  assert.equal(effective.twitter.card, "summary_large_image");
  assert.equal(effective.openGraph.images.length, 1);
  assert.equal(effective.twitter.images.length, 1);
  assert.equal(effective.openGraph.images[0].url, `${SITE_CONFIG.url}${SITE_CONFIG.ogImage}`);
  assert.equal(effective.twitter.images[0].url, `${SITE_CONFIG.url}${SITE_CONFIG.ogImage}`);
  assert.deepEqual(
    [effective.openGraph.images[0].width, effective.openGraph.images[0].height],
    [1200, 630],
  );
  assert.deepEqual(
    [effective.twitter.images[0].width, effective.twitter.images[0].height],
    [1200, 630],
  );
  assert.equal(effective.openGraph.images[0].type, "image/png");
  assert.equal(
    effective.openGraph.images[0].alt,
    "Portfolio de Gustavo Baranda — Full Stack Python Developer",
  );
  assert.equal(effective.twitter.images[0].alt, effective.openGraph.images[0].alt);

  const socialImage = await readFile("public/images/opengraph.png");
  assert.equal(socialImage.subarray(0, 8).toString("hex"), "89504e470d0a1a0a");
  assert.equal(socialImage.readUInt32BE(16), 1200);
  assert.equal(socialImage.readUInt32BE(20), 630);
  await assert.rejects(readFile("src/app/opengraph-image.png"), { code: "ENOENT" });

  const [layout, page, site] = await Promise.all([
    readFile("src/app/[[...locale]]/layout.tsx", "utf8"),
    readFile("src/app/[[...locale]]/page.tsx", "utf8"),
    readFile("src/config/site.ts", "utf8"),
  ]);
  assert.match(layout, /export const metadata = createRootMetadata\(\)/);
  assert.match(page, /generateMetadata/);
  assert.match(page, /createHomeMetadata\(locale\)/);
  const pageMetadataSetup = page.slice(0, page.indexOf("export default async function LocalizedPage"));
  assert.doesNotMatch(pageMetadataSetup, /Full Stack Python Developer especializado|chatflow-agent/);
  assert.doesNotMatch(
    `${layout}\n${page}\n${site}`,
    /Full Stack Developer & Data Science Student|Transformo ideas en soluciones digitales|Portafolio profesional de Gustavo Baranda/,
  );
});

test("canonical, robots and sitemap stay on the public domain across environments", async () => {
  assert.equal(
    resolveSiteUrl({
      NEXT_PUBLIC_BASE_URL: "http://localhost:3000/",
      NODE_ENV: "production",
    }),
    "http://localhost:3000",
  );
  assert.equal(
    resolveSiteUrl({
      NEXT_PUBLIC_BASE_URL: "http://example.test/",
      NODE_ENV: "production",
    }),
    "https://example.test",
  );
  assert.equal(
    resolveSiteUrl({ VERCEL_URL: "portfolio-preview.vercel.app", NODE_ENV: "production" }),
    "https://portfolio-preview.vercel.app",
  );
  assert.equal(resolveSiteUrl({ NODE_ENV: "development" }), "http://localhost:3000");
  assert.equal(resolveSiteUrl({ NODE_ENV: "production" }), SITE_CONFIG.url);

  const robotsConfig = robots();
  assert.deepEqual(robotsConfig.rules, {
    userAgent: "*",
    allow: "/",
    disallow: ["/api/"],
  });
  assert.equal(robotsConfig.sitemap, `${SITE_CONFIG.url}/sitemap.xml`);

  const sitemapEntries = sitemap();
  assert.deepEqual(sitemapEntries, Object.values(CANONICAL_URL_BY_LOCALE).map((url) => ({
    url,
    changeFrequency: "monthly",
    priority: 1,
    alternates: { languages: LANGUAGE_ALTERNATES },
  })));
  assert.ok(sitemapEntries.every((entry) => !("lastModified" in entry)));

  const [layout, page, robotsSource, sitemapSource] = await Promise.all([
    readFile("src/app/[[...locale]]/layout.tsx", "utf8"),
    readFile("src/app/[[...locale]]/page.tsx", "utf8"),
    readFile("src/app/robots.ts", "utf8"),
    readFile("src/app/sitemap.ts", "utf8"),
  ]);
  assert.doesNotMatch(`${layout}\n${page}\n${robotsSource}\n${sitemapSource}`, /getSiteUrl/);
  assert.doesNotMatch(sitemapSource, /new Date\(|lastModified/);
});

test("JSON-LD represents one coherent Person and WebSite with safe serialization", async () => {
  const structuredData = createPortfolioStructuredData();
  assert.equal(structuredData["@context"], "https://schema.org");
  assert.equal(structuredData["@graph"].length, 2);

  const person = structuredData["@graph"][0];
  const website = structuredData["@graph"][1];
  assert.equal(person["@type"], "Person");
  assert.equal(person["@id"], `${SITE_CONFIG.url}/#person`);
  assert.equal(person.name, SITE_CONFIG.name);
  assert.equal(person.jobTitle, "Full Stack Python Developer");
  assert.equal(person.url, CANONICAL_URL_BY_LOCALE["es-AR"]);
  assert.equal(person.description, SITE_CONFIG.description);
  assert.match(person.description, /backend con Django y SQL Server/);
  assert.deepEqual(person.sameAs, [SITE_CONFIG.links.github, SITE_CONFIG.links.linkedin]);
  assert.ok(person.knowsAbout.includes("Python"));
  assert.ok(person.knowsAbout.includes("Django"));
  assert.ok(person.knowsAbout.includes("SQL Server"));
  assert.ok(person.knowsAbout.includes("Conversational AI"));
  assert.ok(person.knowsAbout.includes("Multi-agent systems"));

  const completedInstitutions = EDUCATION
    .filter(({ status }) => status === "Finalizado")
    .map(({ institution }) => institution);
  assert.deepEqual(person.alumniOf.map(({ name }) => name), completedInstitutions);
  assert.ok(person.alumniOf.every(({ "@type": type }) => type === "EducationalOrganization"));
  assert.doesNotMatch(
    person.alumniOf.map(({ name }) => name).join("\n"),
    /Universidad de la Ciudad de Buenos Aires/,
  );

  assert.equal(website["@type"], "WebSite");
  assert.equal(website["@id"], `${SITE_CONFIG.url}/#website`);
  assert.equal(website.url, person.url);
  assert.equal(website.inLanguage, "es-AR");
  assert.equal(website.author["@id"], person["@id"]);
  assert.equal(new Set(structuredData["@graph"].map(({ "@id": id }) => id)).size, 2);
  assert.doesNotMatch(
    JSON.stringify(structuredData),
    /SearchAction|SoftwareApplication|"@type":"Organization"/,
  );

  const unsafeValue = { text: "</script><script>alert('x')</script>" };
  const serializedUnsafeValue = serializeJsonLd(unsafeValue);
  assert.doesNotMatch(serializedUnsafeValue, /</);
  assert.match(serializedUnsafeValue, /\\u003c\/script>/);
  assert.deepEqual(JSON.parse(serializedUnsafeValue), unsafeValue);
  assert.deepEqual(JSON.parse(serializeJsonLd(structuredData)), structuredData);

  const layout = await readFile("src/app/[[...locale]]/layout.tsx", "utf8");
  assert.match(layout, /createPortfolioStructuredData\(locale\)/);
  assert.match(layout, /serializeJsonLd\(structuredData\)/);
  assert.equal((layout.match(/application\/ld\+json/g) ?? []).length, 1);
  assert.doesNotMatch(layout, /const jsonLdPerson|JSON\.stringify\(jsonLdPerson\)/);
});

test("the whole experience card is a native accessible disclosure independent from its link", async () => {
  const exp = EXPERIENCES.find((item) => item.url)!;
  assert.ok(exp);
  assert.equal(nextExpandedExperienceId(null, exp.id), exp.id);
  assert.equal(nextExpandedExperienceId(exp.id, exp.id), null);
  assert.equal(nextExpandedExperienceId(EXPERIENCES[0].id, exp.id), exp.id);

  for (const expanded of [false, true]) {
    const html = renderToStaticMarkup(<ExperienceCard exp={exp} index={0} isExpanded={expanded} onToggle={() => {}} />);
    const buttons = [...html.matchAll(/<button\b[^>]*>([\s\S]*?)<\/button>/g)];
    assert.equal(buttons.length, 1);
    assert.match(buttons[0][0], /class="[^"]*absolute inset-0[^"]*focus-visible:outline-2/);
    assert.doesNotMatch(buttons[0][1], /<(?:a|button)\b/);
    assert.match(html, /<a\b[^>]*href=/);
    assert.match(html, /<a\b[^>]*class="[^"]*pointer-events-auto relative z-20/);
    const controlled = html.match(/aria-controls="([^"]+)"/)?.[1];
    assert.ok(controlled);
    assert.ok(html.includes(`id="${controlled}"`));
    assert.equal(/inert=""/.test(html), !expanded);
    assert.ok(html.includes(`aria-expanded="${expanded}"`));
  }

  const source = await readFile("src/components/about/ExperienceCard.tsx", "utf8");
  assert.doesNotMatch(source, /onKeyDown=/);
  assert.match(source, /pointer-events-none relative z-10/);
  assert.equal([...source.matchAll(/motion-reduce:transition-none/g)].length, 3);
});

test("experience roles are consistent and public technology labels omit versions", () => {
  assert.equal(EXPERIENCES.length, 5);
  assert.deepEqual(
    EXPERIENCES.map(({ company, role }) => [company, role]),
    [
      ["SysPro Consulting", "Full Stack Python Developer"],
      ["Fundación Maldonado", "Full Stack Laravel Developer"],
      ["Solar Banco", "Backend Python Developer"],
      ["Las Verde", "Frontend React Developer"],
      ["Descubriendo Jardín Maternal", "Frontend Developer"],
    ],
  );

  const labels = EXPERIENCES.flatMap(({ mainSkills, skills }) => [...mainSkills, ...skills]);
  assert.ok(labels.includes("Laravel"));
  assert.ok(labels.includes("Django"));
  assert.ok(labels.includes("React"));
  assert.ok(labels.includes("Python"));
  assert.ok(labels.includes("JavaScript"));
  assert.doesNotMatch(labels.join("\n"), /(?:\bDjango|\bLaravel|\bPHP|\bPython|\bReact(?: Router)?|\bJavaScript|\bHTML|\bCSS|\bBootstrap)(?:\.js)?\s*(?:v?\d|ES\d)/i);

  const descriptions = EXPERIENCES.flatMap(({ description }) =>
    Array.isArray(description) ? description : [description],
  ).join("\n");
  assert.doesNotMatch(descriptions, /\b(?:Django|Laravel|PHP|Python|React(?: Router)?|JavaScript|HTML|CSS|Bootstrap)\s*(?:v?\d|ES\d)/i);
  const syspro = EXPERIENCES.find(({ company }) => company === "SysPro Consulting")!;
  assert.ok(Array.isArray(syspro.description));
  assert.equal(syspro.description.length, 4);
  assert.match(syspro.description[0], /plataforma empresarial para la gestión integral/);
  assert.match(syspro.description[1], /coordinación de cargas, gestión de tallys/);
  assert.match(syspro.description[1], /portal público TURNERO_APP/);
  assert.match(syspro.description[2], /desarrollo de Bamby/);
  assert.match(syspro.description[2], /capacidades de integración con inteligencia artificial/);
  assert.match(syspro.description[3], /procesamiento asíncrono/);
  assert.doesNotMatch(syspro.description.join("\n"), /\bRAG\b/i);
  assert.match(descriptions, /visualización web de archivos DICOM/);
  assert.match(descriptions, /liquidez regulatoria, LCR, Value at Risk/);
  assert.match(descriptions, /Firebase y Firestore/);
  assert.match(descriptions, /sitio institucional responsive/);

  const projectLinks = EXPERIENCES.filter(({ url }) => url).map(({ company, url }) => [company, url]);
  assert.deepEqual(projectLinks, [
    ["Las Verde", "https://lasverde.gustavobaranda.com/"],
    ["Descubriendo Jardín Maternal", "https://descubriendo.gustavobaranda.com"],
  ]);
});

test("Descubriendo Jardín keeps its lightweight SVG logo and existing presentation", async () => {
  const [logo, facts, card] = await Promise.all([
    readFile("public/images/descubriendo_jardin.svg", "utf8"),
    readFile("src/data/portfolioFacts.ts", "utf8"),
    readFile("src/components/about/ExperienceCard.tsx", "utf8"),
  ]);

  assert.ok(Buffer.byteLength(logo) < 200_000);
  assert.match(logo, /viewBox="0 0 204 193"/);
  assert.match(logo, /<ellipse[^>]+fill="url\(#pattern0\)"/);
  assert.match(logo, /data:image\/jpeg;base64,/);
  assert.match(facts, /initials: "\/images\/descubriendo_jardin\.svg"/);
  assert.match(card, /width=\{60\}[\s\S]+height=\{60\}[\s\S]+object-contain w-full h-full/);
});

test("education preserves five ordered static records with consistent academic names", async () => {
  assert.equal(EDUCATION.length, 5);
  assert.deepEqual(
    sortEducationByPeriod(EDUCATION).map(({ title, institution, status, period }) => ({
      title,
      institution,
      status,
      period,
    })),
    [
      {
        title: "Licenciatura en Ciencia de Datos",
        institution: "Universidad de la Ciudad de Buenos Aires (Udelaciudad)",
        status: "En curso",
        period: "Marzo 2026 — Actualidad",
      },
      {
        title: "Técnico Superior en Desarrollo de Software",
        institution: "Instituto de Formación Técnica Superior N°29",
        status: "Finalizado",
        period: "Julio 2023 — Diciembre 2025",
      },
      {
        title: "Tramo de Formación Pedagógica",
        institution: "Universidad FASTA",
        status: "Finalizado",
        period: "Agosto 2024 — Diciembre 2025",
      },
      {
        title: "Python Developer",
        institution: "Education IT",
        status: "Finalizado",
        period: "Agosto 2022 — Diciembre 2022",
      },
      {
        title: "Frontend Developer",
        institution: "Coderhouse",
        status: "Finalizado",
        period: "Diciembre 2021 — Julio 2022",
      },
    ],
  );

  for (const [index, education] of sortEducationByPeriod(EDUCATION).entries()) {
    const html = renderToStaticMarkup(<EducationCard edu={education} index={index} />);
    assert.match(html, /<h3\b/);
    assert.ok(html.includes(education.title));
    assert.ok(html.includes(education.status));
    assert.doesNotMatch(html, /<(?:button|a)\b|aria-expanded=|aria-controls=/);
  }

  const section = renderToStaticMarkup(<EducationSection />);
  assert.match(section, /Una formación en constante/);
  assert.match(section, />\s*evolución\s*</);
  assert.match(section, /Formación técnica, universitaria y complementaria que acompaña mi desarrollo profesional\./);
  assert.doesNotMatch(section, /Títulos y cursos que sostienen mi trabajo como desarrollador/);
});

test("collapsed technology filters are inert with a named disclosure and selected category", () => {
  const html = renderToStaticMarkup(<ProjectsGrid />);
  assert.match(html, /aria-expanded="false"[^>]*aria-controls="technology-filters"/);
  assert.match(html, /id="technology-filters"[^>]*inert=""[^>]*aria-hidden="true"/);
  assert.match(html, /aria-pressed="true"/);
});

test("biography keeps its disclosure mounted and CTA wrapper retains responsive width prefixes", () => {
  const bio = renderToStaticMarkup(<HeroBio />);
  assert.match(bio, /id="bio-details"[^>]*inert=""[^>]*aria-hidden="true"/);
  assert.match(bio, /aria-expanded="false" aria-controls="bio-details"/);
  const cta = renderToStaticMarkup(<FillButton href="#projects" className="w-[min(100%,20rem)] md:w-auto">Projects</FillButton>);
  assert.match(cta, /class="min-w-0 max-w-full w-\[min\(100%,20rem\)\] md:w-auto"/);
  assert.match(cta, /<a\b[^>]*href="#projects"/);
  assert.doesNotMatch(cta, /<button\b/);
});

test("biography restores the delayed historical scroll after collapsing", async () => {
  const source = await readFile("src/components/about/HeroBio.tsx", "utf8");
  assert.match(source, /window\.setTimeout\(\(\) => \{/);
  assert.match(source, /window\.scrollTo\(\{ top: 0, behavior: reducedMotion \? "auto" : "smooth" \}\)/);
  assert.match(source, /\}, 420\)/);
});

test("hero projects CTA is a native hash link with the original fill layers", async () => {
  const page = await readFile("src/components/PortfolioPage.tsx", "utf8");
  const button = await readFile("src/components/hero/fill-button.tsx", "utf8");
  const cta = renderToStaticMarkup(
    <FillButton href="#projects" ariaLabel="Ver proyectos">Proyectos</FillButton>,
  );

  assert.match(page, /href=\{localizedSectionHref\(locale, "projects"\)\}/);
  assert.match(page, /<section id="projects"/);
  assert.match(cta, /<a\b/);
  assert.match(cta, /href="#projects"/);
  assert.match(cta, /aria-label="Ver proyectos"/);
  assert.doesNotMatch(button, /preventDefault/);
  assert.match(button, /const \[isFilled, setIsFilled\] = useState\(false\)/);
  assert.match(button, /onPointerDown=\{triggerFill\}/);
  assert.match(button, /onClick=\{triggerFill\}/);
  assert.match(button, /before:duration-500/);
  assert.match(button, /before:ease-out/);
  assert.match(button, /md:hover:before:w-full focus-visible:before:w-full active:before:w-full/);
  assert.match(button, /before:pointer-events-none/);
  assert.match(button, /motion-reduce:before:transition-none/);
  assert.match(button, /relative z-10/);
});

test("hero and biography communicate the backend-focused Python positioning", async () => {
  const page = renderToStaticMarkup(<PortfolioPage locale="es-AR" />);
  assert.match(page, /Full Stack Python Developer/);
  assert.match(page, /Desarrollo software que conecta negocios, tecnología y datos\./);
  assert.match(page, /Especializado en backend con Python, Django y SQL Server\./);
  assert.match(page, /soluciones Full Stack para logística, servicios financieros y medicina laboral/);
  assert.match(page, /proyectos open source como chatflow-agent/);
  assert.doesNotMatch(page, /Transformo ideas en soluciones digitales con código y diseño/);

  const bio = renderToStaticMarkup(<HeroBio />);
  assert.match(bio, /Técnico Superior en Desarrollo de Software/);
  assert.match(bio, /Licenciatura en Ciencia de Datos/);
  assert.match(bio, /backend con Python, Django y SQL Server/);
  assert.match(bio, /reglas de negocio, bases de datos relacionales/);
  assert.match(bio, /logística y depósitos fiscales, servicios financieros/);
  assert.match(bio, /chatflow-agent/);
  assert.match(bio, /creador y mantenedor/);
  assert.match(bio, /mantenible, escalable y fácil de evolucionar/);
  assert.match(bio, /aprendizaje continuo, el trabajo en equipo y la comunicación clara/);
  assert.doesNotMatch(bio, /Licenciatura en Ciencias de Datos/);
});

test("the five main section headings share hierarchy, copy and highlighted words", async () => {
  const about = renderToStaticMarkup(<HeroBio />);
  const experience = renderToStaticMarkup(<ExperienceSection />);
  const education = renderToStaticMarkup(<EducationSection />);
  const page = renderToStaticMarkup(<PortfolioPage locale="es-AR" />);

  for (const html of [about, experience, education]) {
    assert.equal([...html.matchAll(/<h2\b/g)].length, 1);
    assert.match(html, /<header\b/);
    assert.match(html, /text-3xl sm:text-4xl md:text-5xl/);
    assert.match(html, /leading-tight tracking-tight/);
  }

  assert.match(about, /Construyendo el puente entre el/);
  assert.match(about, />código<\/span>/);
  assert.match(about, />datos<\/span>/);
  assert.match(about, /id="about-section-subtitle"/);
  assert.match(about, /Desarrollo soluciones donde la lógica de negocio/);

  assert.match(experience, /Desarrollando/);
  assert.match(experience, />soluciones<\/span>/);
  assert.match(experience, /para desafíos reales\./);
  assert.match(experience, /Mi recorrido desarrollando aplicaciones empresariales, integraciones y soluciones digitales\./);

  assert.match(education, /Una formación en constante/);
  assert.match(education, />evolución<\/span>/);
  assert.match(education, /Formación técnica, universitaria y complementaria que acompaña mi desarrollo profesional\./);

  assert.match(page, /Proyectos que convierten/);
  assert.match(page, />\s*ideas\s*</);
  assert.match(page, /en soluciones\./);
  assert.match(page, /Una selección de desarrollos empresariales, aplicaciones web y proyectos open source\./);
  assert.match(page, /<header class="max-w-3xl space-y-3 sm:space-y-4">/);
  assert.doesNotMatch(page, /Proyectos Destacados|Casos de estudio reales/);
  assert.match(page, /¿Tenés un proyecto en mente\?/);
  assert.match(page, />\s*Hablemos\.\s*</);
  assert.match(page, /Estoy disponible para conversar sobre oportunidades laborales, trabajos freelance y consultoría, y colaboración open source\./);
  assert.doesNotMatch(page, /¿Tienes una idea o proyecto\?|Envíame un mensaje/);
  assert.match(page, /<form aria-busy="false"/);
  assert.match(page, /baranda\.gustavo@gmail\.com/);
  assert.match(page, /grid min-w-0 grid-cols-1 gap-6 items-start lg:grid-cols-2 lg:items-stretch/);

  const sources = [
    await readFile("src/components/about/HeroBio.tsx", "utf8"),
    await readFile("src/components/about/ExperienceSection.tsx", "utf8"),
    await readFile("src/components/about/EducationSection.tsx", "utf8"),
    await readFile("src/components/PortfolioPage.tsx", "utf8"),
  ].join("\n");
  assert.ok((sources.match(/from-violet-600 via-indigo-600 to-blue-600/g) ?? []).length >= 5);
  assert.ok((sources.match(/dark:from-violet-400 dark:via-indigo-400 dark:to-blue-400/g) ?? []).length >= 5);
});

test("contact cards keep natural mobile heights and equalize only on desktop", async () => {
  const [page, form, info] = await Promise.all([
    readFile("src/components/PortfolioPage.tsx", "utf8"),
    readFile("src/components/contact/ContactForm.tsx", "utf8"),
    readFile("src/components/contact/ContactInfo.tsx", "utf8"),
  ]);

  assert.match(page, /grid min-w-0 grid-cols-1 gap-6 items-start lg:grid-cols-2 lg:items-stretch/);
  assert.match(form, /className="min-w-0 w-full rounded-\[0\.35rem\]/);
  assert.match(info, /className="min-w-0 w-full rounded-\[0\.35rem\]/);
  assert.match(form, /justify-between lg:h-full/);
  assert.match(form, /lg:h-full lg:justify-between/);
  assert.match(form, /rows=\{6\}/);
  assert.match(info, /justify-between lg:h-full/);
  assert.doesNotMatch(`${form}\n${info}`, /(?<!lg:)h-full/);
  assert.match(info, /inline-flex w-fit max-w-full/);
  assert.match(info, /dictionary\.contact\.availability/);
});

test("mobile menu footer separates identity, language and controls into centered rows", async () => {
  const [menu, languageSwitcher] = await Promise.all([
    readFile("src/components/header/BurgerMenuMobile.tsx", "utf8"),
    readFile("src/components/common/LanguageSwitcher.tsx", "utf8"),
  ]);

  assert.match(menu, /flex flex-col items-center gap-3/);
  assert.match(menu, /<\/div>\s*<LanguageSwitcher \/>\s*<div className="flex items-center justify-center gap-4">/);
  assert.match(menu, /<ThemeToggle \/>\s*<SocialLinks[^>]+includeEmail=\{false\}/);
  assert.equal((languageSwitcher.match(/inline-flex min-h-8 min-w-8 items-center justify-center/g) ?? []).length, 2);
});

test("editable contact controls keep a zoom-safe font size", async () => {
  const form = await readFile("src/components/contact/ContactForm.tsx", "utf8");

  assert.equal((form.match(/px-3\.5 py-2\.5 text-base/g) ?? []).length, 4);
  assert.doesNotMatch(form, /px-3\.5 py-2\.5 text-xs sm:text-sm/);
});

test("project disclosure keeps one mounted detail region and animates a reversible height", async () => {
  const project = PROJECTS.find((item) => item.solution.length > 160)!;
  const target = `project-solution-${project.id}`;
  for (const expanded of [false, true]) {
    const html = renderToStaticMarkup(
      <ProjectCard project={project} index={0} expanded={expanded} />,
    );
    assert.ok(html.includes(`id="${target}"`));
    assert.ok(html.includes(`aria-controls="${target}"`));
    assert.ok(html.includes(`aria-expanded="${expanded}"`));
    assert.ok(html.includes(`aria-hidden="${!expanded}"`));
  }

  const split = splitProjectSolution(project.solution);
  assert.ok(split.summary.length > 0);
  assert.ok(split.detail.length > 0);
  assert.equal(`${split.summary} ${split.detail}`, project.solution);

  const source = await readFile("src/components/projects/ProjectCard.tsx", "utf8");
  assert.match(source, /height: isExpanded \? "auto" : 0/);
  assert.match(source, /duration: reducedMotion \? 0 : 0\.36/);
  assert.match(source, /duration: reducedMotion \? 0 : 0\.22/);
  assert.match(source, /will-change-\[height,opacity\]/);
  assert.doesNotMatch(source, /mode="popLayout"|layout="size"|setTimeout/);
});

test("project rows derive closed alignment per block and keep mobile and odd rows natural", async () => {
  const grid = renderToStaticMarkup(<ProjectsGrid />);
  const gridSource = await readFile("src/components/projects/ProjectsGrid.tsx", "utf8");
  const cardSource = await readFile("src/components/projects/ProjectCard.tsx", "utf8");

  const shortCard = {
    meta: 28,
    heading: 62,
    challenge: 104,
    solution: 88,
    control: 30,
    stack: 76,
    footer: 42,
  };
  const longCard = {
    meta: 34,
    heading: 98,
    challenge: 182,
    solution: 116,
    control: 34,
    stack: 112,
    footer: 50,
  };
  assert.deepEqual(
    getProjectRowBlockMinHeights([shortCard, longCard], true),
    longCard,
  );
  const disproportionateNarrativeCard = {
    ...longCard,
    challenge: shortCard.challenge + 81,
  };
  assert.deepEqual(
    getProjectRowBlockMinHeights([shortCard, disproportionateNarrativeCard], true),
    {
      ...longCard,
      challenge: shortCard.challenge + 81,
    },
  );
  assert.deepEqual(getProjectRowBlockMinHeights([shortCard, longCard], false), {});
  assert.deepEqual(getProjectRowBlockMinHeights([longCard], true), {});

  const djangoProjects = filterProjects(sortProjectsByPriority(PROJECTS), "all", {
    id: "django",
    label: "Django",
    aliases: ["django"],
  });
  const djangoRows = groupProjectsIntoRows(djangoProjects);
  assert.equal(djangoProjects.length, 3);
  assert.deepEqual(djangoRows.map((row) => row.length), [2, 1]);
  assert.deepEqual(getProjectRowBlockMinHeights([shortCard], true), {});

  assert.equal(
    [...grid.matchAll(/grid grid-cols-1 md:grid-cols-2 gap-6 sm:gap-8 items-start/g)].length,
    Math.ceil(PROJECTS.length / 2),
  );
  assert.deepEqual(PROJECT_CARD_BLOCKS, [
    "meta",
    "heading",
    "challenge",
    "solution",
    "control",
    "stack",
    "footer",
  ]);
  assert.match(gridSource, /getBoundingClientRect\(\)\.height/);
  assert.match(gridSource, /--project-row-\$\{block\}/);
  assert.match(gridSource, /window\.matchMedia\("\(min-width: 768px\)"\)/);
  assert.match(gridSource, /useLayoutEffect/);
  assert.doesNotMatch(gridSource, /NARRATIVE_ALIGNMENT_MAX_DELTA|hasExcessiveNarrativeDelta/);
  assert.match(cardSource, /minHeight: isDesktop \? `var\(--project-row-\$\{block\}\)` : undefined/);
  assert.match(cardSource, /group relative self-start flex flex-col/);
  assert.match(cardSource, /equalizeHeight \? "md:h-full md:self-stretch" : ""/);
  assert.doesNotMatch(`${gridSource}\n${cardSource}`, /ResizeObserver|setTimeout|grid-rows-subgrid|row-span-3/);
  assert.doesNotMatch(cardSource, /min-h-\[(?:\d|\d+px)/);
  assert.doesNotMatch(cardSource, /min-h-20|sm:min-h-22|closedMinHeight/);
});

test("project rows preserve synchronized closed, independent single-open and synchronized double-open states", () => {
  const pair = [
    { id: "syspro-logistica" },
    { id: "chatflow-agent" },
  ];
  const empty = new Set<string>();
  const firstExpanded = updateExpandedProjectIds(empty, "syspro-logistica", true);
  const bothExpanded = updateExpandedProjectIds(firstExpanded, "chatflow-agent", true);
  const secondOnly = updateExpandedProjectIds(bothExpanded, "syspro-logistica", false);
  const closedAgain = updateExpandedProjectIds(secondOnly, "chatflow-agent", false);

  assert.deepEqual([...empty], []);
  assert.deepEqual([...firstExpanded], ["syspro-logistica"]);
  assert.deepEqual([...bothExpanded], ["syspro-logistica", "chatflow-agent"]);
  assert.deepEqual([...secondOnly], ["chatflow-agent"]);
  assert.deepEqual([...closedAgain], []);
  assert.equal(shouldEqualizeProjectRow(pair, empty), false);
  assert.equal(shouldEqualizeProjectRow(pair, firstExpanded), false);
  assert.equal(shouldEqualizeProjectRow(pair, secondOnly), false);
  assert.equal(shouldEqualizeProjectRow(pair, bothExpanded), true);
  assert.equal(shouldEqualizeProjectRow(pair, closedAgain), false);
  assert.equal(shouldEqualizeProjectRow(pair.slice(0, 1), bothExpanded), false);

  const filteredPair = [
    { id: "chatflow-agent" },
    { id: "fundacion-medicina" },
  ];
  assert.equal(shouldEqualizeProjectRow(filteredPair, bothExpanded), false);
  const filteredPairExpanded = new Set(filteredPair.map(({ id }) => id));
  assert.equal(shouldEqualizeProjectRow(filteredPair, filteredPairExpanded), true);

  const closedCard = renderToStaticMarkup(
    <ProjectCard project={PROJECTS[0]} index={0} expanded={false} equalizeHeight={false} />,
  );
  const independentlyExpandedCard = renderToStaticMarkup(
    <ProjectCard project={PROJECTS[0]} index={0} expanded equalizeHeight={false} />,
  );
  const equalizedCard = renderToStaticMarkup(
    <ProjectCard project={PROJECTS[0]} index={0} expanded equalizeHeight />,
  );

  for (const naturalCard of [closedCard, independentlyExpandedCard]) {
    assert.match(naturalCard, /self-start/);
    assert.doesNotMatch(naturalCard, /md:h-full|md:self-stretch/);
    assert.doesNotMatch(naturalCard, /md:flex-1/);
  }
  assert.match(equalizedCard, /self-start[^\"]*md:h-full md:self-stretch/);
  assert.match(equalizedCard, /<div class="md:flex-1">/);
  assert.match(equalizedCard, /<\/div><section[^>]*class="mt-4 pt-4 border-t border-soft"/);

  const projectWithoutDisclosure = {
    ...PROJECTS[0],
    solution: "Solución breve sin contenido adicional.",
  };
  const noDisclosureCard = renderToStaticMarkup(
    <ProjectCard project={projectWithoutDisclosure} index={0} expanded={false} />,
  );
  assert.doesNotMatch(noDisclosureCard, /aria-controls="project-solution-/);
  assert.doesNotMatch(noDisclosureCard, />Leer más<|>Read more</);
  assert.equal(shouldEqualizeProjectRow(pair, firstExpanded), false);
});

test("project row measurements recalculate across locale, filters and viewport without depending on theme", async () => {
  const gridSource = await readFile("src/components/projects/ProjectsGrid.tsx", "utf8");
  const cardSource = await readFile("src/components/projects/ProjectCard.tsx", "utf8");
  const spanishIds = getProjects("es-AR").map(({ id }) => id);
  const englishIds = getProjects("en").map(({ id }) => id);

  assert.deepEqual(englishIds, spanishIds);
  assert.match(gridSource, /getProjects\(locale\), \[locale\]/);
  assert.match(gridSource, /\[clearBlockHeights, measureClosedBlocks, scheduleClosedMeasurement\]/);
  assert.match(gridSource, /window\.addEventListener\("resize", resetMeasurement\)/);
  assert.match(gridSource, /document\.fonts\?\.ready\.then\(resetMeasurement\)/);
  assert.match(gridSource, /key=\{row\.map\(\(\{ id \}\) => id\)\.join\("-"\)\}/);
  assert.match(gridSource, /key=\{`\$\{selectedCategory\}-\$\{activeTechLabel \|\| "all-tech"\}`\}/);
  assert.deepEqual(getProjectRowBlockMinHeights([{ challenge: 20 }, { challenge: 40 }], false), {});
  assert.match(cardSource, /minHeight: isDesktop \? `var\(--project-row-\$\{block\}\)` : undefined/);
  assert.match(cardSource, /surface-card/);
  assert.match(cardSource, /dark:hover:shadow-indigo-950\/30/);
  assert.doesNotMatch(gridSource, /resolvedTheme|useTheme|document\.documentElement\.classList/);
});

test("projects prioritize professional relevance and keep category and technology filters", () => {
  assert.equal(PROJECTS.length, 11);
  assert.equal(new Set(PROJECTS.map(({ id }) => id)).size, PROJECTS.length);
  const originalProjectIds = [
    "syspro-logistica",
    "mhine-home",
    "gusflow-kanban",
    "fundacion-medicina",
    "weatherflow-api",
    "solar-banco-etl",
    "portfolio-personal",
    "las-verde-ecommerce",
    "maternal-descubriendo",
  ];
  assert.ok(originalProjectIds.every((id) => PROJECTS.some((project) => project.id === id)));
  assert.ok(
    PROJECTS.every(({ category }) =>
      ["full-stack", "apis", "opensource"].includes(category),
    ),
  );
  const sorted = sortProjectsByPriority(PROJECTS);
  assert.deepEqual(
    sorted.slice(0, 4).map(({ id }) => id),
    ["syspro-logistica", "chatflow-agent", "chatflow-agent-docs", "solar-banco-etl"],
  );
  assert.equal(new Set(PROJECTS.map(({ priority }) => priority)).size, PROJECTS.length);

  assert.ok(filterProjects(sorted, "all", null).length === 11);
  assert.ok(filterProjects(sorted, "opensource", null).some(({ id }) => id === "chatflow-agent"));
  assert.ok(
    filterProjects(sorted, "all", {
      id: "python",
      label: "Python",
      aliases: ["python", "pytest"],
    }).some(({ id }) => id === "chatflow-agent"),
  );
  assert.ok(filterProjects(sorted, "all", "SQLite").some(({ id }) => id === "chatflow-agent"));
});

test("chatflow-agent uses verified public claims and project labels omit framework versions", () => {
  const chatflow = PROJECTS.find(({ id }) => id === "chatflow-agent")!;
  assert.equal(chatflow.company, "Open Source · Creador y mantenedor");
  assert.equal(chatflow.githubUrl, "https://github.com/GustavoBaranda/chatflow-agent");
  assert.equal(chatflow.image, "/images/chatflow-agent-logo.svg");
  assert.equal(chatflow.packageUrl, "https://pypi.org/project/chatflow-agent/");
  assert.equal(chatflow.documentationUrl, "https://chatflowagent.org/es/docs");
  assert.match(chatflow.solution, /framework Python open source y async-first/);
  assert.match(chatflow.solution, /handoffs/);
  assert.match(chatflow.solution, /CLI, Telegram y WhatsApp/);
  assert.match(chatflow.solution, /distribución en PyPI/);
  assert.match(chatflow.solution, /revisión de contribuciones/);
  assert.doesNotMatch(`${chatflow.challenge} ${chatflow.solution}`, /\bRAG\b|producción|enterprise/i);
  const html = renderToStaticMarkup(<ProjectCard project={chatflow} index={0} />);
  assert.match(html, /href="https:\/\/github\.com\/GustavoBaranda\/chatflow-agent"/);
  assert.match(html, /href="https:\/\/pypi\.org\/project\/chatflow-agent\/"/);
  assert.match(html, /href="https:\/\/chatflowagent\.org\/es\/docs"/);
  assert.match(html, /alt="Logo oficial de chatflow-agent/);
  assert.match(html, /aria-controls="project-solution-chatflow-agent"/);

  const publicCopy = PROJECTS.flatMap(({ solution, tags }) => [solution, ...tags]).join("\n");
  assert.doesNotMatch(
    publicCopy,
    /\b(?:Next\.js|React|Django|Laravel|PHP|Python|React Router|JavaScript|HTML|CSS|Bootstrap|Tailwind CSS|NextAuth)\s*(?:v?\d|ES\d)/i,
  );
  assert.match(publicCopy, /OpenAPI 3/);
});

test("the three highlighted project narratives are precise and balanced", () => {
  const syspro = PROJECTS.find(({ id }) => id === "syspro-logistica")!;
  const chatflow = PROJECTS.find(({ id }) => id === "chatflow-agent")!;
  const portfolio = PROJECTS.find(({ id }) => id === "portfolio-personal")!;

  assert.match(syspro.challenge, /turnos, documentación y movimientos de mercadería/);
  assert.match(syspro.solution, /participo en el diseño, la implementación y la integración/);
  assert.match(syspro.solution, /turnero público/);
  assert.match(syspro.solution, /procesamiento asíncrono y comunicación en tiempo real/);
  assert.doesNotMatch(syspro.solution, /diseñé e implementé la arquitectura|pyHanko|Huawei Cloud|ReportLab/);

  assert.match(chatflow.challenge, /desacoplar modelos, herramientas, canales y estado de sesión/);
  assert.match(chatflow.solution, /creador y mantenedor/);
  assert.match(chatflow.solution, /framework Python open source/);

  assert.match(portfolio.challenge, /presencia profesional/);
  assert.match(portfolio.challenge, /clara, accesible y adaptable/);
  assert.match(portfolio.solution, /arquitectura de componentes reutilizables/);
  assert.match(portfolio.solution, /diseño responsive/);
  assert.doesNotMatch(`${portfolio.challenge} ${portfolio.solution}`, /Lighthouse|\b100\b|altamente escalable/i);

  for (const project of [syspro, chatflow, portfolio]) {
    assert.ok(project.challenge.length >= 140 && project.challenge.length <= 260);
    assert.ok(project.solution.length >= 250 && project.solution.length <= 500);
  }
});

test("project media uses responsive reserved ratios and content-safe presentation variants", async () => {
  const presentations = new Set(PROJECTS.map((project) => project.imagePresentation));
  assert.deepEqual(presentations, new Set(["interface", "wide-logo", "square-logo"]));

  for (const project of PROJECTS) {
    const html = renderToStaticMarkup(<ProjectCard project={project} index={0} />);
    assert.match(html, /aspect-video sm:aspect-\[2\/1\]/);
    if (project.image) {
      assert.match(html, /object-contain/);
      if (!project.image.endsWith(".svg")) {
        assert.match(html, /sizes="\(max-width: 768px\) 100vw, \(max-width: 1200px\) 50vw, 600px"/);
      }
      if (project.imagePresentation === "interface") assert.match(html, /object-contain object-top/);
      else assert.match(html, /object-contain object-center/);
    } else {
      assert.match(html, /role="img"/);
      assert.match(html, /Open Source/);
      assert.match(html, /chatflow-agent/);
      assert.doesNotMatch(html, /<img\b/);
    }
  }

  const [logo, docsScreenshot] = await Promise.all([
    readFile("public/images/chatflow-agent-logo.svg", "utf8"),
    readFile("public/images/chatflow-agent-docs.png"),
  ]);
  assert.match(logo, /<svg/);
  assert.equal(docsScreenshot.subarray(0, 8).toString("hex"), "89504e470d0a1a0a");
  assert.equal(docsScreenshot.readUInt32BE(16), 1440);
  assert.equal(docsScreenshot.readUInt32BE(20), 900);

  const source = await readFile("src/components/projects/ProjectCard.tsx", "utf8");
  assert.doesNotMatch(source, /object-cover/);
  assert.doesNotMatch(source, /\bh-44\b|\bh-52\b|\bh-56\b/);
  assert.match(source, /satisfies Record<ProjectItem\["imagePresentation"\], string>/);
});

test("project links avoid persistent underlines and retain hover and focus affordances", async () => {
  const project = PROJECTS.find(({ demoUrl, githubUrl }) => demoUrl && githubUrl)!;
  const html = renderToStaticMarkup(<ProjectCard project={project} index={0} />);
  const source = await readFile("src/components/projects/ProjectCard.tsx", "utf8");

  assert.ok((source.match(/no-underline/g) ?? []).length >= 4);
  assert.doesNotMatch(source, /hover:underline|underline-offset/);
  assert.match(source, /hover:text-indigo-800 dark:hover:text-indigo-300/);
  assert.match(source, /text-muted hover:text-foreground/);
  assert.ok((source.match(/focus-visible:ring-2 focus-visible:ring-indigo-500/g) ?? []).length >= 2);
  assert.ok((source.match(/group-hover\/(?:link|github):translate-x-0\.5/g) ?? []).length >= 2);
  assert.ok(html.includes(`href="${project.demoUrl}"`));
  assert.ok(html.includes(`href="${project.githubUrl}"`));
  assert.equal((html.match(/target="_blank"/g) ?? []).length, 2);
});


test("mobile trigger exposes its dialog relationship and toggle state", () => {
  for (const active of [false, true]) {
    const html = renderToStaticMarkup(<Menu active={active} setActive={() => {}} />);
    assert.match(html, /type="button"/);
    assert.match(html, /aria-controls="mobile-navigation"/);
    assert.match(html, /aria-haspopup="dialog"/);
    assert.ok(html.includes(`aria-expanded="${active}"`));
    assert.equal([...html.matchAll(/<span\b/g)].length, 3);
    assert.doesNotMatch(html, /<svg\b/);
  }
  assert.match(renderToStaticMarkup(<ThemeToggle />), /aria-label="Cambiar tema"/);
});

test("mobile drawer does not introduce a second close button or independent X", () => {
  const html = renderToStaticMarkup(<BurgerMenuMobile updateMenu={() => {}} />);
  assert.doesNotMatch(html, /aria-label="Cerrar menú"/);
  assert.doesNotMatch(html, /menu-close|✕/);
});

test("theme toggle restores the original SVG sequences with an atomic page-theme switch", async () => {
  const [toggle, icons, css] = await Promise.all([
    readFile("src/components/common/ThemeToggle.tsx", "utf8"),
    readFile("src/components/common/ThemeIcons.tsx", "utf8"),
    readFile("src/app/globals.css", "utf8"),
  ]);
  assert.match(toggle, /MoonIcon, SunIcon/);
  assert.doesNotMatch(toggle, /document\.startViewTransition/);
  assert.doesNotMatch(toggle, /theme-transition|theme-changing|prepareThemeTransition/);
  assert.match(toggle, /useSyncExternalStore\(subscribeMotion, getReducedMotion, \(\) => false\)/);
  assert.match(icons, /dur="30s"/);
  assert.match(icons, /repeatCount="indefinite"/);
  assert.match(icons, /begin="0\.6s"/);
  assert.match(icons, /\+6s/);
  assert.match(icons, /reducedMotion/);
  assert.doesNotMatch(icons, /w-full h-auto/);
  assert.doesNotMatch(css, /theme-transition|theme-changing|::view-transition/);
  assert.match(css, /\.theme-toggle \{[\s\S]*background-color: transparent/);
});

test("theme-specific logos preserve the original geometry and avoid degrading CSS filters", async () => {
  const [original, headerLight, headerDark, heroDark, header, hero, page] = await Promise.all([
    readFile("public/images/logo.svg", "utf8"),
    readFile("public/images/logo-header.svg", "utf8"),
    readFile("public/images/logo-header-dark.svg", "utf8"),
    readFile("public/images/logo-hero-dark.svg", "utf8"),
    readFile("src/components/header/index.tsx", "utf8"),
    readFile("src/components/hero/TiltImage.tsx", "utf8"),
    readFile("src/components/PortfolioPage.tsx", "utf8"),
  ]);
  const paths = (svg: string) => [...svg.matchAll(/<path\b[^>]*\bd="([^"]+)"/g)]
    .map((match) => match[1].replace(/\s+/g, " ").trim());

  assert.equal(paths(original).length, 3);
  assert.deepEqual(paths(headerLight), paths(original));
  assert.deepEqual(paths(headerDark), paths(original));
  assert.deepEqual(paths(heroDark), paths(original));
  assert.match(headerLight, /viewBox="72 42 450 342"/);
  assert.match(headerDark, /viewBox="72 42 450 342"/);
  assert.match(heroDark, /viewBox="0 0 595\.3 416"/);
  assert.doesNotMatch(headerLight, /<image\b/);
  assert.doesNotMatch(headerDark, /<image\b/);
  assert.doesNotMatch(heroDark, /<image\b/);
  assert.match(header, /src="\/images\/logo-header\.svg"/);
  assert.match(header, /src="\/images\/logo-header-dark\.svg"/);
  assert.doesNotMatch(header, /dark:(?:invert|brightness)/);
  assert.match(header, /group-hover:scale-115/);
  assert.match(header, /duration-300 ease-out/);
  assert.match(header, /group-hover:drop-shadow-/);
  assert.match(hero, /darkSrc\?: string/);
  assert.match(hero, /dark:opacity-0/);
  assert.match(hero, /dark:opacity-100/);
  assert.match(page, /darkSrc="\/images\/logo-hero-dark\.svg"/);
});

test("mobile drawer has no decorative curve or horizontal overflow source", async () => {
  const [drawer, css] = await Promise.all([
    readFile("src/components/header/BurgerMenuMobile.tsx", "utf8"),
    readFile("src/app/globals.css", "utf8"),
  ]);
  assert.doesNotMatch(drawer, /SvgCurve|svgCurve/);
  assert.match(css, /\.mobile-navigation-dialog[\s\S]*overflow: hidden/);
  assert.doesNotMatch(css, /\.svgCurve/);
});

test("hamburger preserves the original three-line Motion keyframes and half-second easing", async () => {
  const source = ts.createSourceFile("Menu.tsx", await readFile("src/components/header/Menu.tsx", "utf8"), ts.ScriptTarget.Latest, true, ts.ScriptKind.TSX);
  const variants: unknown[] = [];
  const value = (node: ts.Expression): unknown => {
    if (ts.isStringLiteral(node)) return node.text;
    if (ts.isArrayLiteralExpression(node)) return node.elements.map((item) => value(item as ts.Expression));
    if (ts.isObjectLiteralExpression(node)) return Object.fromEntries(node.properties.map((property) => {
      assert.ok(ts.isPropertyAssignment(property));
      return [property.name.getText(source), value(property.initializer)];
    }));
    assert.fail(`Unexpected keyframe syntax: ${node.getText(source)}`);
  };
  const visit = (node: ts.Node) => {
    if (ts.isJsxSelfClosingElement(node) && node.tagName.getText(source) === "motion.span") {
      const attribute = node.attributes.properties.find((item) => ts.isJsxAttribute(item) && item.name.getText(source) === "variants");
      assert.ok(attribute && ts.isJsxAttribute(attribute) && attribute.initializer && ts.isJsxExpression(attribute.initializer) && attribute.initializer.expression);
      variants.push(value(attribute.initializer.expression));
    }
    ts.forEachChild(node, visit);
  };
  visit(source);
  assert.deepEqual(variants, [
    { open: { rotate: ["0deg", "0deg", "45deg"], top: ["35%", "50%", "50%"] }, closed: { rotate: ["45deg", "0deg", "0deg"], top: ["50%", "50%", "35%"] } },
    { open: { rotate: ["0deg", "0deg", "-45deg"] }, closed: { rotate: ["-45deg", "0deg", "0deg"] } },
    { open: { rotate: ["0deg", "0deg", "-45deg"], left: "calc(50% - 10px)", bottom: ["35%", "50%", "50%"] }, closed: { rotate: ["-45deg", "0deg", "0deg"], left: "calc(50% - 5px)", bottom: ["50%", "50%", "35%"] } },
  ]);
  assert.match(source.text, /duration: reducedMotion \? 0 : 0\.5/);
  assert.match(source.text, /ease: "easeInOut"/);
});

test("dialog closes after exit and a quick reopen cancels that close", () => {
  let closes = 0;
  const dialog = { open: true, close() { this.open = false; closes++; } };
  assert.equal(closeNavigationDialogAfterExit(dialog, true), false);
  assert.equal(dialog.open, true);
  assert.equal(closes, 0);
  assert.equal(closeNavigationDialogAfterExit(dialog, false), true);
  assert.equal(dialog.open, false);
  assert.equal(closes, 1);
  assert.equal(closeNavigationDialogAfterExit(dialog, false), true);
  assert.equal(closes, 1);
});

test("mobile drawer restores original entrance, exit and item timing", async () => {
  const animation = await readFile("src/components/header/Animation.ts", "utf8");
  assert.equal([...animation.matchAll(/duration: 0\.8/g)].length, 4);
  assert.equal([...animation.matchAll(/delay: 0\.05 \* i/g)].length, 2);
  const header = await readFile("src/components/header/index.tsx", "utf8");
  assert.match(header, /onExitComplete=\{finishMenuClose\}/);
  assert.match(header, /event\.preventDefault\(\); closeMenu\(\)/);
  assert.match(header, /closeNavigationDialogAfterExit\(dialog, activeRef\.current\)/);
});
