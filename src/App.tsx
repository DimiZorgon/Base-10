export default function App() {
  return (
    <main className="game-shell">
      <header className="masthead">
        <div className="brand-lockup">
          <div className="brand-mark" aria-hidden="true">
            10
          </div>
          <div>
            <p className="eyebrow">CALCUL MENTAL · DÉFENSE</p>
            <h1>BASE-10</h1>
          </div>
        </div>
        <p className="masthead-note">Le calcul est ta meilleure défense.</p>
      </header>

      <section className="intro-panel" aria-labelledby="intro-title">
        <div>
          <p className="eyebrow">TON TERRAIN D’ENTRAÎNEMENT</p>
          <h2 id="intro-title">Prêt·e à défendre la base ?</h2>
          <p className="intro-copy">
            Les billes de calcul arrivent. À toi de résoudre leurs expressions,
            de placer tes tours et de protéger la base.
          </p>
        </div>
        <div className="status-stamp" aria-label="Le jeu démarre">
          <span className="status-dot" />
          <span>JEU EN PRÉPARATION</span>
        </div>
      </section>
    </main>
  )
}
