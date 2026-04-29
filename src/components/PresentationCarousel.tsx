"use client";

import { useState } from "react";
import styles from "./PresentationCarousel.module.css";

const presentations = [
  {
    id: 1,
    title: "한디스 디자인 공모전",
    date: "2026. 01. 03",
    bgColor: "#1a1a2e",
    label: "Digital Contrast Theme",
    labelSub: "2026",
    accent: "#333",
  },
  {
    id: 2,
    title: "여름전 중간 발표",
    date: "2026. 01. 10",
    bgColor: "#0d1b2a",
    label: "PREDIVE",
    accent: "#1a5fa0",
  },
  {
    id: 3,
    title: "4조_겨울 전시 최종 발표",
    date: "2026. 02. 16",
    bgColor: "#e8f4f8",
    label: "D-7",
    accent: "#1e3a5f",
    isLight: true,
    dday: "D-7",
  },
  {
    id: 4,
    title: "디 최종 발표",
    date: "2026. 01. 15",
    bgColor: "#c8a82a",
    label: "herfield",
    accent: "#8a6a00",
  },
  {
    id: 5,
    title: "오 면접",
    date: "2026. 01. 07",
    bgColor: "#b0c4d8",
    label: "",
    accent: "#7090a8",
    isLight: true,
  },
];

const cardTransforms = [
  { translateX: -360, translateZ: -180, rotateY: 22, scale: 0.78, opacity: 0.55 },
  { translateX: -200, translateZ: -90,  rotateY: 14, scale: 0.88, opacity: 0.8  },
  { translateX: 0,    translateZ: 0,    rotateY: 0,  scale: 1,    opacity: 1    },
  { translateX: 200,  translateZ: -90,  rotateY: -14,scale: 0.88, opacity: 0.8  },
  { translateX: 360,  translateZ: -180, rotateY: -22,scale: 0.78, opacity: 0.55 },
];

export default function PresentationCarousel() {
  const [current, setCurrent] = useState(2);

  const prev = () => setCurrent((c) => Math.max(0, c - 1));
  const next = () => setCurrent((c) => Math.min(presentations.length - 1, c + 1));

  return (
    <div className={styles.wrapper}>
      <div className={styles.scene}>
        {presentations.map((p, i) => {
          const offset = i - current;
          const clampedOffset = Math.max(-2, Math.min(2, offset));
          const t = cardTransforms[clampedOffset + 2];
          const isCenter = offset === 0;

          return (
            <div
              key={p.id}
              className={styles.card}
              style={{
                transform: `translateX(${t.translateX}px) translateZ(${t.translateZ}px) rotateY(${t.rotateY}deg) scale(${t.scale})`,
                opacity: Math.abs(offset) > 2 ? 0 : t.opacity,
                zIndex: isCenter ? 10 : 5 - Math.abs(offset),
                pointerEvents: isCenter ? "auto" : "none",
              }}
            >
              <div
                className={`${styles.cardInner} ${p.isLight ? styles.light : ""}`}
                style={{ background: p.bgColor }}
              >
                {p.dday && (
                  <span className={styles.dday}>{p.dday}</span>
                )}
                <div className={styles.cardContent}>
                  {p.label && (
                    <div className={styles.cardLabel} style={{ color: p.isLight ? p.accent : "rgba(255,255,255,0.7)" }}>
                      {p.label}
                    </div>
                  )}
                  {p.labelSub && (
                    <div className={styles.cardLabelSub}>{p.labelSub}</div>
                  )}
                </div>
              </div>
              <div className={styles.cardMeta}>
                <span className={styles.cardTitle}>{p.title}</span>
                <span className={styles.cardDate}>{p.date}</span>
              </div>
            </div>
          );
        })}
      </div>

      <div className={styles.pagination}>
        <button className={styles.arrow} onClick={prev} disabled={current === 0}>
          ‹
        </button>
        <span className={styles.pageNum}>
          {current + 1} / {presentations.length}
        </span>
        <button className={styles.arrow} onClick={next} disabled={current === presentations.length - 1}>
          ›
        </button>
      </div>
    </div>
  );
}
