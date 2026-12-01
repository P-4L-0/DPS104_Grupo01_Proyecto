"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import styles from "./page.module.css";
import { ListaReportes, type Reporte } from "./components/ListaReporte";
import IssueDetail from "./components/IssueDetail";
import { SAMPLE_ISSUES, CATEGORY_LABELS, STATUS_LABELS } from "./data/issues";
import type { Issue, IssueStatus } from "./data/issues";
import AdminLogin from "./components/AdminLogin";
import AdminReports from "./components/AdminReports";

type View = "home" | "admin-login" | "admin";

const FILTER_OPTIONS = ["Todos", "En revision", "Pendientes", "Resuelto"];
const CATEGORIES = ["Todos", "Baches", "Alumbrado", "Drenajes", "Basura"];

const ADMIN_USERNAME = "admin";
const ADMIN_PASSWORD = "admin123";

const STATS = [
  { label: "Reportes totales", value: 24, variant: "total" },
  { label: "Recién reportados", value: 8, variant: "reported" },
  { label: "En reparación", value: 6, variant: "inprogress" },
  { label: "Resueltos", value: 10, variant: "resolved" },
];

export default function App() {
  const router = useRouter();
  const [issues, setIssues] = useState<Issue[]>(SAMPLE_ISSUES);
  const [view, setView] = useState<View>("home");
  const [adminAuthenticated, setAdminAuthenticated] = useState(false);

  const [selectedIssueId, setSelectedIssueId] = useState<string | null>(null);
  const [trackedIds, setTrackedIds] = useState<string[]>([]);
  const [upvotedIds, setUpvotedIds] = useState<string[]>([]);

  const selectedIssue =
    issues.find((issue) => issue.id === selectedIssueId) ?? null;

  const reportesIniciales: Reporte[] = issues.map((issue) => ({
    id: issue.id,
    titulo: issue.title,
    categoria: CATEGORY_LABELS[issue.category],
    ubicacion: `${issue.neighborhood}, ${issue.city}`,
    estado: STATUS_LABELS[issue.status],
    fecha: new Intl.DateTimeFormat("es-SV", {
      day: "2-digit",
      month: "short",
      year: "numeric",
    }).format(new Date(issue.reportedAt)),
    imagenUrl: issue.photoUrl ?? "",
  }));

  function handleLogin(username: string, password: string): boolean {
    if (username === ADMIN_USERNAME && password === ADMIN_PASSWORD) {
      setAdminAuthenticated(true);
      setView("admin");
      return true;
    }
    return false;
  }

  function handleLogout() {
    setAdminAuthenticated(false);
    setView("home");
  }

  function handleStatusChange(id: string, status: IssueStatus) {
    setIssues((prev) =>
      prev.map((item) =>
        item.id === id
          ? { ...item, status, updatedAt: new Date().toISOString() }
          : item
      )
    );
  }

  function handleToggleTrack(id: string) {
    setTrackedIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  }

  function handleToggleUpvote(id: string) {
    setUpvotedIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  }

  return (
    <div className={styles.appPage}>
      {view === "admin-login" && (
        <AdminLogin
          onLogin={handleLogin}
          onCancel={() => setView("home")}
        />
      )}

      {view === "admin" && (
        <AdminReports
          issues={issues}
          onStatusChange={handleStatusChange}
          onOpenIssue={(id) => {
            setSelectedIssueId(id);
            setView("home");
          }}
          onLogout={handleLogout}
        />
      )}

      {view === "home" && (
        <>
          {/* Hero */}
          <section className={styles.hero}>
            <div className={styles.heroFlagAccent} />
            <div className={styles.heroGlow} />

            <div className={styles.heroContainer}>
              <div className={styles.heroTop}>
                <div>
                  <div className={styles.heroBadgeRow}>
                    <div className={styles.heroFlagMini}>
                      <div className={`${styles.heroFlagStripe} ${styles.heroFlagStripeBlue}`} />
                      <div className={`${styles.heroFlagStripe} ${styles.heroFlagStripeWhite}`} />
                      <div className={`${styles.heroFlagStripe} ${styles.heroFlagStripeBlue}`} />
                    </div>
                    <span className={styles.heroEyebrow}>El Salvador · Plataforma de acción ciudadana</span>
                  </div>

                  <h1 className={styles.heroTitle}>
                    Reportar<br />
                    <span className={styles.heroTitleAccent}>Reportes Comunitarios</span>{" "}
                  </h1>

                  <p className={styles.heroSubtitle}>
                    Reportá problemas locales en Comunidad — baches, cortes de energía y tragantes bloqueados — y seguí cada paso hasta su solución.
                  </p>
                </div>

                <div className={styles.heroCtaBox}>
                  <button
                    type="button"
                    onClick={() => router.push("/reportar/paso-1")}
                    className={`${styles.btnPrimary} ${styles.heroCtaBtn}`}
                  >
                    + Reportar un problema
                  </button>
                  <p className={styles.heroCtaHint}>Te tomará menos de 2 minutos</p>
                </div>
              </div>

              {/* Stats row */}
              <div className={styles.statsGrid}>
                {STATS.map((stat, index) => (
                  <div key={index} className={`${styles.statCard} ${styles[`statCard_${stat.variant}`]}`}>
                    <p className={`${styles.statCardValue} ${styles[`statCardValue_${stat.variant}`]}`}>
                      {stat.value}
                    </p>
                    <p className={styles.statCardLabel}>{stat.label}</p>
                  </div>
                ))}
              </div>
            </div>
          </section>

          <main className={`${styles.appMain} ${styles.appMainFeed}`}>
            {selectedIssue ? (
              <IssueDetail
                issue={selectedIssue}
                tracked={trackedIds.includes(selectedIssue.id)}
                upvoted={upvotedIds.includes(selectedIssue.id)}
                onTrack={handleToggleTrack}
                onUpvote={handleToggleUpvote}
                onBack={() => setSelectedIssueId(null)}
              />
            ) : (
              <div className={styles.appLayout}>
                <div className={styles.appStream}>
                  {/* Controls */}
                  <div className={styles.controlsBar}>
                    <div className={styles.filterGroup}>
                      {FILTER_OPTIONS.map((f, index) => (
                        <button
                          type="button"
                          key={f}
                          className={`${styles.filterBtn} ${index === 0 ? styles.filterBtnActive : ""}`}
                        >
                          {f}
                        </button>
                      ))}
                    </div>

                    <div className={styles.viewToggle}>
                      <button type="button" className={`${styles.viewToggleBtn} ${styles.viewToggleBtnActive}`}>
                        Cuadrícula
                      </button>
                      <button type="button" className={styles.viewToggleBtn}>
                        Mapa
                      </button>
                    </div>
                  </div>

                  {/* Categorias */}
                  <div className={styles.categoryChips}>
                    {CATEGORIES.map((cat, index) => (
                      <button
                        type="button"
                        key={cat}
                        className={`${styles.categoryChip} ${index === 0 ? styles.categoryChipActive : ""}`}
                      >
                        {cat}
                      </button>
                    ))}
                  </div>

                  {/* Seguimiento de Reportes */}
                  <aside className={`${styles.statCard} ${styles.sidebarAside}`}>
                    <p className={styles.emptyStateTitle}>Reportes seguidos</p>
                    <p className={styles.emptyStateSubtitle}>Aquí aparecerán tus casos guardados.</p>
                  </aside>

                  {/* Stream */}
                  <div className={styles.issuesGrid}>
                    <ListaReportes
                      reportes={reportesIniciales}
                      onSelectReporte={(id) => setSelectedIssueId(id)}
                    />
                  </div>
                </div>
              </div>
            )}
          </main>
        </>
      )}
    </div>
  );
}