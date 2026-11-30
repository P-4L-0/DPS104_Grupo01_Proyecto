"use client";

import type { Issue } from "../data/issues";
import { CATEGORY_LABELS, STATUS_LABELS } from "../data/issues";
import StatusBadge from "./StatusBadge";
import StatusTracker from "./StatusTracker";
import { CategoryIcon, PinIcon } from "./Icons";
import styles from "../IssueDetail.module.css";

interface Props {
  issue: Issue;
  tracked: boolean;
  upvoted: boolean;
  onTrack: (id: string) => void;
  onUpvote: (id: string) => void;
  onBack: () => void;
}

function formatDate(dateStr: string) {
  return new Date(dateStr).toLocaleDateString("es-SV", {
    month: "short",
    day: "numeric",
    year: "numeric",
  });
}

const STATUS_CLASS: Record<string, string> = {
  reported: styles.statusReported,
  inprogress: styles.statusInProgress,
  resolved: styles.statusResolved,
};

export default function IssueDetail({
  issue,
  tracked,
  upvoted,
  onTrack,
  onUpvote,
  onBack,
}: Props) {
  return (
    <div className={styles.container}>
      <button type="button" onClick={onBack} className={styles.backBtn}>
        ← Volver a los reportes
      </button>

      <div className={styles.card}>
        <div className={`${styles.statusBar} ${STATUS_CLASS[issue.status]}`} />

        {issue.photoUrl && (
          <div className={styles.photoWrapper}>
            <img src={issue.photoUrl} alt={issue.title} className={styles.photo} />
          </div>
        )}

        <div className={styles.content}>
          <div className={styles.headerRow}>
            <div>
              <div className={styles.categoryRow}>
                <CategoryIcon category={issue.category} className={styles.categoryIcon} />
                <span className={styles.categoryLabel}>
                  {CATEGORY_LABELS[issue.category]}
                </span>
              </div>
              <h2 className={styles.title}>{issue.title}</h2>
              <p className={styles.locationRow}>
                <PinIcon className={styles.pinIcon} />
                <span>
                  {issue.address}, {issue.neighborhood} · {issue.city}
                </span>
              </p>
            </div>
            <div>
              <StatusBadge status={issue.status} />
            </div>
          </div>

          <p className={styles.description}>{issue.description}</p>

          <div className={styles.trackerBox}>
            <p className={styles.sectionEyebrow}>Progreso del reporte</p>
            <StatusTracker status={issue.status} />
          </div>

          <div className={styles.metaGrid}>
            {[
              { label: "Reportado por", value: issue.reportedBy },
              { label: "Ciudad", value: issue.city },
              { label: "Fecha del reporte", value: formatDate(issue.reportedAt) },
              { label: "Apoyos de la comunidad", value: issue.upvotes + (upvoted ? 1 : 0) },
            ].map(({ label, value }) => (
              <div key={label} className={styles.metaCard}>
                <p className={styles.metaLabel}>{label}</p>
                <p className={styles.metaValue}>{value}</p>
              </div>
            ))}
          </div>

          <div className={styles.actionsRow}>
            <button
              type="button"
              onClick={() => onUpvote(issue.id)}
              className={`${styles.actionBtn} ${upvoted ? styles.actionBtnUpvoted : ""}`}
            >
              Apoyar · {issue.upvotes + (upvoted ? 1 : 0)}
            </button>
            <button
              type="button"
              onClick={() => onTrack(issue.id)}
              className={`${styles.actionBtn} ${tracked ? styles.actionBtnTracked : ""}`}
            >
              {tracked ? "Siguiendo" : "Seguir reporte"}
            </button>
          </div>

          <div>
            <p className={styles.sectionEyebrow}>Historial de actividad</p>
            {issue.statusHistory.map((entry, i) => (
              <div key={i} className={styles.timelineItem}>
                <div className={styles.timelineTrack}>
                  <div className={`${styles.timelineDot} ${STATUS_CLASS[entry.status]}`} />
                  {i < issue.statusHistory.length - 1 && (
                    <div className={styles.timelineLine} />
                  )}
                </div>
                <div className={styles.timelineBody}>
                  <p className={styles.timelineStatus}>{STATUS_LABELS[entry.status]}</p>
                  <p className={styles.timelineNote}>{entry.note}</p>
                  <p className={styles.timelineDate}>{formatDate(entry.date)}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}