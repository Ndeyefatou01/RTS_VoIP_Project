// Logique Alpine.js de la page résultats (affichage données uniquement)
// Les graphiques sont gérés par le script inline en bas de resultats.html

function resultatApp() {
  return {
    hasData: false,
    params: {},
    results: {},
    codecs: BandwidthEngine.CODECS,

    init() {
      const p = sessionStorage.getItem('voip_params');
      const r = sessionStorage.getItem('voip_results');
      if (!p || !r) { window.location.href = 'index.html'; return; }

      this.params  = JSON.parse(p);
      this.results = JSON.parse(r);
      this.hasData = true;
    },

    descErlang() {
      const { A, N } = this.results;
      const { gos, erlangModel } = this.params;
      const fn = erlangModel === 'B' ? ErlangEngine.erlangB : ErlangEngine.erlangC;
      const blockingAtN    = (fn(N, A) * 100).toFixed(2);
      const blockingAtNm1  = (fn(N - 1, A) * 100).toFixed(2);
      return 'Avec un trafic offert de ' + A + ' Erlangs et un GoS cible de ' + gos +
        '%, le modèle Erlang ' + erlangModel + ' détermine qu\'il faut au minimum ' + N +
        ' circuits (blocage = ' + blockingAtN + '%). Avec ' + (N - 1) +
        ' circuits, le blocage monterait à ' + blockingAtNm1 +
        '%, ce qui dépasserait le seuil accepté.';
    },

    descSensibilite() {
      const { A, N } = this.results;
      const { gos, erlangModel } = this.params;
      const A150 = parseFloat((A * 1.5).toFixed(1));
      const A200 = parseFloat((A * 2.0).toFixed(1));
      const N150 = erlangModel === 'B'
        ? ErlangEngine.circuitsB(A150, gos)
        : ErlangEngine.circuitsC(A150, gos);
      const N200 = erlangModel === 'B'
        ? ErlangEngine.circuitsB(A200, gos)
        : ErlangEngine.circuitsC(A200, gos);
      return 'La barre orange représente votre configuration actuelle (' + A +
        ' Erlangs → ' + N + ' circuits). Si le trafic augmente de 50% (' + A150 +
        ' Erlangs), il faudrait ' + N150 + ' circuits (+' + (N150 - N) +
        '). Si le trafic double (' + A200 + ' Erlangs), il faudrait ' + N200 +
        ' circuits (+' + (N200 - N) + ').';
    },
  };
}
