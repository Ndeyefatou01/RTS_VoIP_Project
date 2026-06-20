// Moteur Erlang B et C — dimensionnement du nombre de circuits

class ErlangEngine {

  // Erlang B récursif (numériquement stable, sans factorielles)
  // Donne la probabilité de blocage pour N circuits et trafic A (Erlangs)
  static erlangB(N, A) {
    let B = 1.0;
    for (let i = 1; i <= N; i++) {
      B = (A * B) / (i + A * B);
    }
    return B;
  }

  // Erlang C : probabilité qu'un appel soit mis en attente
  static erlangC(N, A) {
    if (A >= N) return 1.0; // saturation
    const B = ErlangEngine.erlangB(N, A);
    return Math.min((N * B) / (N - A * (1 - B)), 1.0);
  }

  // Nombre minimum de circuits pour Erlang B
  static circuitsB(A, gosPercent) {
    const gos = gosPercent / 100;
    for (let N = 1; N <= 500; N++) {
      if (ErlangEngine.erlangB(N, A) <= gos) return N;
    }
    return 500;
  }

  // Nombre minimum de circuits pour Erlang C
  static circuitsC(A, gosPercent) {
    const gos = gosPercent / 100;
    for (let N = Math.ceil(A) + 1; N <= 500; N++) {
      if (ErlangEngine.erlangC(N, A) <= gos) return N;
    }
    return 500;
  }

  // Points de la courbe de blocage (pour graphique)
  static blockingCurve(A, Nopt, model) {
    const labels = [], data = [];
    const start = Math.max(1, Nopt - 5);
    const end   = Nopt + 10;
    for (let N = start; N <= end; N++) {
      labels.push(N);
      const val = model === 'B'
        ? ErlangEngine.erlangB(N, A) * 100
        : ErlangEngine.erlangC(N, A) * 100;
      data.push(parseFloat(val.toFixed(3)));
    }
    return { labels, data };
  }

  // Analyse de sensibilité : N optimal pour différentes valeurs de A
  static sensitivityCurve(baseA, gosPercent, model) {
    const labels = [], data = [];
    for (let factor = 0.5; factor <= 2.05; factor += 0.1) {
      const A = parseFloat((baseA * factor).toFixed(2));
      const N = model === 'B'
        ? ErlangEngine.circuitsB(A, gosPercent)
        : ErlangEngine.circuitsC(A, gosPercent);
      labels.push(A.toFixed(1) + ' E');
      data.push(N);
    }
    return { labels, data };
  }
}
