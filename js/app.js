// Logique de la page de saisie (index.html)

function app() {
  return {
    formError: '',
    codecs: BandwidthEngine.CODECS,

    params: {
      users: 100,
      activity: 0.1,
      callDuration: 3,
      gos: 1,
      codec: 'G729',
      erlangModel: 'B',
      vad: 'non',
      networkDelay: 40,
    },

    init() {
      // Recharge les paramètres précédents si disponibles
      const saved = sessionStorage.getItem('voip_params');
      if (saved) this.params = JSON.parse(saved);
    },

    computedN() {
      const { users, activity, callDuration } = this.params;
      if (!users || !activity || !callDuration) return 0;
      return Math.round(users * activity * (60 / callDuration));
    },

    computedA() {
      const n = this.computedN();
      const h = this.params.callDuration / 60;
      return (n * h).toFixed(2);
    },

    validate() {
      const p = this.params;
      if (!p.users || p.users < 1)               return 'Le nombre d\'utilisateurs doit être ≥ 1.';
      if (!p.activity || p.activity <= 0)         return 'Le taux d\'activité doit être > 0.';
      if (p.activity > 1)                         return 'Le taux d\'activité doit être ≤ 1.';
      if (!p.callDuration || p.callDuration <= 0) return 'La durée d\'appel doit être > 0.';
      if (!p.gos || p.gos <= 0)                   return 'Le GoS doit être > 0%.';
      return '';
    },

    calculate() {
      this.formError = this.validate();
      if (this.formError) return;

      const A = parseFloat(this.computedA());
      const N = this.params.erlangModel === 'B'
        ? ErlangEngine.circuitsB(A, this.params.gos)
        : ErlangEngine.circuitsC(A, this.params.gos);

      const bw     = BandwidthEngine.totalBw(this.params.codec, N, this.params.vad);
      const delay  = QoSEngine.delay(this.params.codec, this.params.networkDelay);
      const jitter = QoSEngine.jitter(this.params.networkDelay);
      const mos    = QoSEngine.mos(delay, jitter, this.params.codec);

      const results = {
        A, N, bw, delay, jitter, mos,
        delayOk:  delay <= 150,
        jitterOk: jitter <= 30,
        mosOk:    parseFloat(mos) >= 3.5,
        bwPerCall: BandwidthEngine.bwPerCall(this.params.codec).toFixed(1),
        interpretation: QoSEngine.interpretation(mos, delay, jitter, this.params.gos),
      };

      // Stockage pour les pages suivantes
      sessionStorage.setItem('voip_params',  JSON.stringify(this.params));
      sessionStorage.setItem('voip_results', JSON.stringify(results));

      window.location.href = 'resultats.html';
    },
  };
}
