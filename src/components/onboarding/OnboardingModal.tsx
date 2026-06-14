import { useState, useEffect } from "react";
import { ROLE_LABELS, type ProfileWithRole } from "@/types/cofeel";

interface Props {
  user: ProfileWithRole;
  onClose: () => void;
}

const ONBOARDING_KEY = (id: string) => `cofeel_onboarding_v1_${id}`;

export function hasSeenOnboarding(userId: string): boolean {
  try { return localStorage.getItem(ONBOARDING_KEY(userId)) === "1"; } catch { return false; }
}

export function markOnboardingSeen(userId: string) {
  try { localStorage.setItem(ONBOARDING_KEY(userId), "1"); } catch {}
}

export function resetOnboarding(userId: string) {
  try { localStorage.removeItem(ONBOARDING_KEY(userId)); } catch {}
}

interface Slide {
  icon: string;
  title: string;
  body: string;
  tips?: string[];
}

function buildSlides(user: ProfileWithRole): Slide[] {
  const firstName = user.name.split(" ")[0];
  const roleLabel = ROLE_LABELS[user.role];

  return [
    {
      icon: "👋",
      title: `Bienvenue ${firstName} !`,
      body: `Cofeel vous aide à gérer les contributions de votre communauté en toute transparence. Votre rôle actuel : ${roleLabel}.`,
      tips: [
        "Application 100% mobile, installable comme une app native",
        "Vos données sont sécurisées et synchronisées en temps réel",
      ],
    },
    {
      icon: "🧭",
      title: "Naviguer en 5 onglets",
      body: "Tout est accessible depuis la barre du bas de l'écran.",
      tips: [
        "🏠 Accueil — vue d'ensemble de vos évènements",
        "🎯 Évènements — détails et participation",
        "✅ Valider — actions en attente (avec badge)",
        "📊 Rapports — statistiques et graphiques",
        "☰ Plus — membres, audit, paramètres",
      ],
    },
    {
      icon: "💰",
      title: "Le cycle d'une contribution",
      body: "Chaque contribution suit 3 étapes pour garantir la fiabilité.",
      tips: [
        "1️⃣ Soumission — le contributeur enregistre son envoi",
        "2️⃣ Validation Collector — vérification du reçu",
        "3️⃣ Validation Superviseur — confirmation finale",
        "❌ Un rejet 3 fois consécutif rend le rejet définitif",
      ],
    },
    {
      icon: "🎯",
      title: "Vous êtes prêt !",
      body: "Quelques astuces pour bien démarrer :",
      tips: [
        "🌙 Basculez en mode sombre via l'icône en haut",
        "🔔 Activez les notifications push dans Paramètres",
        "🌐 Changez la langue (FR / EN) dans Paramètres",
        "❓ Vous pouvez revoir ce guide à tout moment depuis Paramètres",
      ],
    },
  ];
}

export default function OnboardingModal({ user, onClose }: Props) {
  const [step, setStep] = useState(0);
  const slides = buildSlides(user);
  const slide = slides[step];
  const isLast = step === slides.length - 1;

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") finish();
      if (e.key === "ArrowRight") next();
      if (e.key === "ArrowLeft") prev();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [step]);

  const next = () => { if (isLast) finish(); else setStep(step + 1); };
  const prev = () => { if (step > 0) setStep(step - 1); };
  const finish = () => { markOnboardingSeen(user.id); onClose(); };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="onb-title"
      style={{
        position: "fixed", inset: 0, zIndex: 1000,
        background: "rgba(6, 8, 15, 0.75)",
        display: "flex", alignItems: "center", justifyContent: "center",
        padding: 16, backdropFilter: "blur(4px)",
      }}
      onClick={(e) => { if (e.target === e.currentTarget) finish(); }}
    >
      <div
        style={{
          width: "100%", maxWidth: 420,
          background: "var(--bg)", color: "var(--fg)",
          border: "1px solid var(--bd)", borderRadius: 20,
          padding: 24, boxShadow: "0 20px 60px rgba(0,0,0,0.4)",
          display: "flex", flexDirection: "column", gap: 16,
          maxHeight: "90vh", overflowY: "auto",
        }}
      >
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
          <div style={{ fontSize: 11, fontWeight: 700, color: "var(--gold)", letterSpacing: 1 }}>
            DÉCOUVERTE · {step + 1}/{slides.length}
          </div>
          <button
            onClick={finish}
            aria-label="Passer l'introduction"
            style={{ background: "transparent", border: "none", color: "var(--muted)", fontSize: 12, cursor: "pointer", padding: 4 }}
          >
            Passer ✕
          </button>
        </div>

        <div style={{ textAlign: "center", fontSize: 56, lineHeight: 1 }}>{slide.icon}</div>

        <h2 id="onb-title" style={{ fontSize: 22, fontWeight: 800, textAlign: "center", margin: 0, fontFamily: "'Playfair Display', serif" }}>
          {slide.title}
        </h2>

        <p style={{ fontSize: 14, lineHeight: 1.5, textAlign: "center", color: "var(--muted)", margin: 0 }}>
          {slide.body}
        </p>

        {slide.tips && (
          <ul style={{ listStyle: "none", padding: 0, margin: 0, display: "flex", flexDirection: "column", gap: 8 }}>
            {slide.tips.map((tip, i) => (
              <li key={i} style={{
                fontSize: 12, lineHeight: 1.4,
                background: "var(--bg2, rgba(232,185,90,0.08))",
                border: "1px solid var(--bd)",
                borderRadius: 10, padding: "8px 12px",
              }}>
                {tip}
              </li>
            ))}
          </ul>
        )}

        {/* Progress dots */}
        <div style={{ display: "flex", justifyContent: "center", gap: 6, marginTop: 4 }}>
          {slides.map((_, i) => (
            <button
              key={i}
              onClick={() => setStep(i)}
              aria-label={`Aller à l'étape ${i + 1}`}
              style={{
                width: i === step ? 24 : 8, height: 8, borderRadius: 4,
                background: i === step ? "var(--gold)" : "var(--bd)",
                border: "none", cursor: "pointer", transition: "all 0.2s",
              }}
            />
          ))}
        </div>

        {/* Actions */}
        <div style={{ display: "flex", gap: 8, marginTop: 4 }}>
          {step > 0 && (
            <button className="btn bo" style={{ flex: 1 }} onClick={prev} aria-label="Précédent">
              ← Précédent
            </button>
          )}
          <button className="btn bg" style={{ flex: step > 0 ? 2 : 1 }} onClick={next} aria-label={isLast ? "Terminer" : "Suivant"}>
            {isLast ? "🚀 Commencer" : "Suivant →"}
          </button>
        </div>
      </div>
    </div>
  );
}
