"use client";

import type { IssueStatus } from "../data/issues";
import styles from "../IssueDetail.module.css";

interface StatusTrackerProps {
  status: IssueStatus;
}

const STEPS: { key: IssueStatus; label: string; stepNumber: number }[] = [
  { key: "reported", label: "Reportado", stepNumber: 1 },
  { key: "inprogress", label: "En revisión", stepNumber: 2 },
  { key: "resolved", label: "Resuelto", stepNumber: 3 },
];

const STATUS_ORDER: Record<IssueStatus, number> = {
  reported: 1,
  inprogress: 2,
  resolved: 3,
};

export default function StatusTracker({ status }: StatusTrackerProps) {
  const currentStep = STATUS_ORDER[status];
  const barColorClass =
    status === "resolved"
      ? styles.statusResolved
      : status === "inprogress"
      ? styles.statusInProgress
      : styles.statusReported;

  return (
    <div className={styles.trackerGrid}>
      {STEPS.map((step) => {
        const isCompleted = step.stepNumber <= currentStep;
        return (
          <div key={step.key} className={styles.trackerStep}>
            <div
              className={`${styles.trackerBar} ${isCompleted ? barColorClass : ""}`}
            />
            <span
              className={`${styles.trackerLabel} ${
                isCompleted ? styles.trackerLabelActive : ""
              }`}
            >
              {step.label}
            </span>
          </div>
        );
      })}
    </div>
  );
}