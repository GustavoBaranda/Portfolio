"use client";

import { motion } from "framer-motion";
import Image from "next/image";
import { MapPin } from "lucide-react";
import { Calendar } from "@/components/common/icons/legacyLucideIcons";
import { COLOR_MAP, cardVariants, calculateNormalizedDuration, Experience } from "@/data/aboutData";
import { RefObject, useId } from "react";
import { useI18n } from "@/i18n/LocaleProvider";

export interface ExperienceCardProps {
  exp: Experience;
  index: number;
  isExpanded: boolean;
  onToggle: () => void;
  cardRef?: RefObject<HTMLDivElement | null>;
}

export default function ExperienceCard({
  exp,
  index,
  isExpanded,
  onToggle,
  cardRef,
}: ExperienceCardProps) {
  const { locale, dictionary } = useI18n();
  const detailsId = useId();
  const colors = COLOR_MAP[exp.color] || COLOR_MAP.syspro;
  const displayDuration = calculateNormalizedDuration(
    exp.startDate,
    exp.endDate,
    exp.duration,
    locale,
  );

  return (
    <motion.div
      ref={cardRef}
      custom={index}
      variants={cardVariants}
      initial="hidden"
      whileInView="visible"
      viewport={{ once: true, amount: 0.15 }}
      className="relative pl-0 sm:pl-16"
    >
      {/* Timeline dot */}
      <div
        className={`hidden sm:block sm:absolute sm:left-5 top-7 h-4 w-4 rounded-full ${colors.dot} ring-4 ${colors.ring} ring-offset-2 ring-offset-background z-20`}
        aria-hidden="true"
      />

      {/* Card with an independent disclosure and project link. */}
      <div
        className={`relative w-full text-left rounded-[0.35rem] border ${colors.border} surface-card p-4 sm:p-5 transition-all duration-300 motion-reduce:transition-none`}
      >
        <button
          type="button"
          onClick={onToggle}
          aria-expanded={isExpanded}
          aria-controls={detailsId}
          aria-label={`${isExpanded ? dictionary.experience.collapse : dictionary.experience.expand} ${dictionary.experience.eyebrow.toLowerCase()} ${exp.company}`}
          className="absolute inset-0 z-0 cursor-pointer rounded-[0.35rem] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-current"
        />

        <div className="pointer-events-none relative z-10">
        {/* Header row with logo */}
        <div className="flex items-start gap-4">
          {/* Company logo / initials */}
          <div
            className="hidden sm:flex shrink-0 h-16 w-16 rounded-[0.35rem] items-center justify-center p-2 bg-white border border-soft shadow-xs"
            aria-hidden="true"
          >
            {exp.initials ? (
              <Image
                src={exp.initials}
                alt={`${exp.company} logo`}
                width={60}
                height={60}
                className="object-contain w-full h-full"
              />
            ) : (
              <span className={`font-bold text-lg ${colors.heading}`}>
                {exp.company
                  .split(" ")
                  .map((w) => w[0])
                  .slice(0, 2)
                  .join("")}
              </span>
            )}
          </div>

          {/* Details */}
          <div className="space-y-2 flex-1 min-w-0">
            {/* Header: Title on top-left, Badge + Chevron on top-right */}
            <div className="flex items-start justify-between gap-2.5 sm:gap-4">
              <div className="flex-1 min-w-0">
                <h3 className={`text-base sm:text-xl font-bold leading-snug ${colors.heading}`}>
                  <span className="flex w-full items-start justify-between gap-3 text-left">
                    <span>{exp.role}</span>
                    <span aria-hidden="true" className={`shrink-0 text-sm transition-transform duration-200 motion-reduce:transition-none ${isExpanded ? "rotate-180" : ""}`}>▼</span>
                  </span>
                </h3>
                <p className="text-xs sm:text-sm font-semibold text-foreground mt-0.5">
                  {exp.company}{" "}
                  {exp.type && <span className="font-normal opacity-80">• {exp.type}</span>}{" "}
                  {exp.modalidad && <span className="font-normal opacity-80">• {exp.modalidad}</span>}
                </p>
              </div>

              {/* Duration badge & Chevron */}
              <div className="flex items-center gap-1.5 sm:gap-3 shrink-0 pt-0.5">
                <span
                  className={`hidden sm:inline-block text-[0.65rem] font-bold px-2.5 py-0.5 rounded-[0.35rem] border uppercase tracking-wider ${colors.badge}`}
                >
                  {displayDuration}
                </span>

              </div>
            </div>

            {/* Main tech chips */}
            <div className="flex flex-wrap gap-1.5 pt-0.5">
              {exp.mainSkills.map((skill) => (
                <span
                  key={skill}
                  className={`text-[0.65rem] font-semibold uppercase tracking-wider px-2 py-0.5 rounded-[0.35rem] border ${colors.badge}`}
                >
                  {skill}
                </span>
              ))}
            </div>

            {/* Dates & Location */}
            <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-foreground/80 font-medium italic pt-0.5">
              <span className="inline-flex items-center gap-1">
                <Calendar className="w-3 h-3 shrink-0 opacity-70" aria-hidden="true" />
                {exp.period}
              </span>
              {exp.location && (
                <span className="inline-flex items-center gap-1">
                  <MapPin className="w-3 h-3 shrink-0 opacity-70" aria-hidden="true" />
                  {exp.location}
                </span>
              )}
            </div>
          </div>
        </div>

        {/* Collapsible accordion body — CSS grid (no framer height:auto = fewer freezes on mobile) */}
        <div
          id={detailsId}
          inert={!isExpanded}
          aria-hidden={!isExpanded}
          className={`grid transition-[grid-template-rows] duration-300 ease-in-out motion-reduce:transition-none ${
            isExpanded ? "grid-rows-[1fr]" : "grid-rows-[0fr]"
          }`}
        >
          <div className="min-h-0 overflow-hidden">
            <div className="pt-5 mt-5 border-t border-soft space-y-4">
              <div className="space-y-3 text-sm sm:text-base text-foreground/90 leading-relaxed">
                {(Array.isArray(exp.description) ? exp.description : [exp.description]).map(
                  (paragraph) => <p key={paragraph}>{paragraph}</p>,
                )}
              </div>

              <div className="space-y-2">
                <p className="text-xs font-semibold uppercase tracking-wider text-muted">
                  {dictionary.experience.technologiesLabel}
                </p>
                <div className="flex flex-wrap gap-1.5 items-center">
                  {exp.skills.map((skill) => (
                    <span
                      key={skill}
                      className={`text-[0.72rem] sm:text-xs px-2 py-0.5 sm:px-2.5 sm:py-1 rounded-[0.35rem] border font-medium leading-normal transition-all ${colors.skillBg} ${colors.skillText} ${colors.skillBorder}`}
                    >
                      {skill}
                    </span>
                  ))}
                </div>
              </div>

              {exp.url && (
                <div className="pt-2">
                  <a
                    href={exp.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className={`pointer-events-auto relative z-20 inline-flex items-center gap-1.5 text-xs font-semibold hover:underline ${colors.heading}`}
                  >
                    {dictionary.experience.viewProject} ↗
                  </a>
                </div>
              )}
            </div>
          </div>
        </div>
        </div>
      </div>
    </motion.div>
  );
}
