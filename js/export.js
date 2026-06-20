// Logique de la page export (export.html)

function exportApp() {
  return {
    hasData: false,
    pdfLoading: false,
    params: {},
    results: {},
    erlangChart: null,
    sensitivityChart: null,

    init() {
      const p = sessionStorage.getItem('voip_params');
      const r = sessionStorage.getItem('voip_results');
      if (!p || !r) { window.location.href = 'index.html'; return; }

      this.params  = JSON.parse(p);
      this.results = JSON.parse(r);
      this.hasData = true;

      // Génère les graphiques dans les canvas cachés pour le PDF
      this.$nextTick(() => this.buildHiddenCharts());
    },

    buildHiddenCharts() {
      const { A, N } = this.results;
      const { gos, erlangModel } = this.params;

      const erlang = ErlangEngine.blockingCurve(A, N, erlangModel);
      this.erlangChart = new Chart(
        document.getElementById('erlangChartHidden').getContext('2d'),
        {
          type: 'line',
          data: {
            labels: erlang.labels,
            datasets: [
              {
                label: 'Blocage % (Erlang ' + erlangModel + ')',
                data: erlang.data,
                borderColor: '#2563eb',
                backgroundColor: 'rgba(37,99,235,0.1)',
                fill: true,
                tension: 0.4,
              },
              {
                label: 'GoS cible (' + gos + '%)',
                data: erlang.labels.map(() => gos),
                borderColor: '#ef4444',
                borderDash: [5, 5],
                pointRadius: 0,
              },
            ],
          },
          options: {
            responsive: false,
            animation: false,
            plugins: { legend: { position: 'bottom' } },
            scales: {
              x: { title: { display: true, text: 'Nombre de circuits N' } },
              y: { title: { display: true, text: 'Blocage (%)' }, min: 0 },
            },
          },
        }
      );

      const sens       = ErlangEngine.sensitivityCurve(A, gos, erlangModel);
      const currentIdx = Math.round(sens.labels.length * 0.333);
      this.sensitivityChart = new Chart(
        document.getElementById('sensitivityChartHidden').getContext('2d'),
        {
          type: 'bar',
          data: {
            labels: sens.labels,
            datasets: [{
              label: 'Circuits N requis',
              data: sens.data,
              backgroundColor: sens.labels.map((_, i) => i === currentIdx ? '#f59e0b' : '#3b82f6'),
              borderRadius: 4,
            }],
          },
          options: {
            responsive: false,
            animation: false,
            plugins: { legend: { position: 'bottom' } },
            scales: {
              x: { title: { display: true, text: 'Trafic offert A' } },
              y: { title: { display: true, text: 'Circuits N' } },
            },
          },
        }
      );
    },

    exportCSV() {
      const rows = [
        ['Paramètre', 'Valeur', 'Unité / Norme'],
        ['Utilisateurs',         this.params.users,        '—'],
        ['Taux activité',        this.params.activity,     '—'],
        ['Durée appel',          this.params.callDuration, 'minutes'],
        ['GoS',                  this.params.gos,          '%'],
        ['Codec',                this.params.codec,        '—'],
        ['Modèle Erlang',        this.params.erlangModel,  'B=blocage / C=attente'],
        ['VAD',                  this.params.vad,          '—'],
        ['Délai réseau estimé',  this.params.networkDelay, 'ms'],
        ['Trafic A',             this.results.A,           'Erlang'],
        ['Circuits N',           this.results.N,           'circuits'],
        ['Bande passante',       this.results.bw,          'kbps / Mbps'],
        ['Délai bout en bout',   this.results.delay,       'ms (ITU-T G.114 < 150ms)'],
        ['Gigue',                this.results.jitter,      'ms (RFC 3550 < 30ms)'],
        ['MOS',                  this.results.mos,         '/5 (ITU-T P.800 >= 3.5)'],
        ['Interprétation',       this.results.interpretation, '—'],
      ];
      const csv  = rows.map(r => r.map(v => '"' + String(v).replace(/"/g, '""') + '"').join(',')).join('\n');
      const blob = new Blob(['﻿' + csv], { type: 'text/csv;charset=utf-8;' });
      const a    = document.createElement('a');
      a.href     = URL.createObjectURL(blob);
      a.download = 'dimensionnement_voip_' + new Date().toISOString().slice(0, 10) + '.csv';
      a.click();
    },

    async exportPDF() {
      this.pdfLoading = true;
      await this.$nextTick();

      const { jsPDF } = window.jspdf;
      const doc    = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' });
      const margin = 15;
      let y = margin;

      // En-tête
      doc.setFillColor(37, 99, 235);
      doc.rect(0, 0, 210, 28, 'F');
      doc.setTextColor(255, 255, 255);
      doc.setFontSize(14); doc.setFont('helvetica', 'bold');
      doc.text('Outil de Dimensionnement VoIP', margin, 11);
      doc.setFontSize(9);  doc.setFont('helvetica', 'normal');
      doc.text('ESP/UCAD — DIC2 INFO / M1 GLSI · Dr FALL · ' + new Date().toLocaleDateString('fr-FR'), margin, 19);
      doc.text('Réseaux Télécoms et Services · 2025-2026', margin, 24);
      y = 36;

      // Section 1 : Paramètres
      doc.setTextColor(30, 30, 30);
      doc.setFontSize(11); doc.setFont('helvetica', 'bold');
      doc.text('1. Paramètres saisis', margin, y); y += 7;

      const paramRows = [
        ['Utilisateurs',           String(this.params.users)],
        ['Taux d\'activité',       String(this.params.activity)],
        ['Durée appel',            this.params.callDuration + ' min'],
        ['Grade de service (GoS)', this.params.gos + '%'],
        ['Codec',                  this.params.codec],
        ['Modèle Erlang',          'Erlang ' + this.params.erlangModel],
        ['VAD',                    this.params.vad],
        ['Délai réseau estimé',    (this.params.networkDelay || 40) + ' ms'],
      ];
      doc.setFontSize(9);
      paramRows.forEach(([k, v], i) => {
        if (i % 2 === 0) { doc.setFillColor(245, 247, 250); doc.rect(margin, y - 4, 180, 6, 'F'); }
        doc.setFont('helvetica', 'bold');   doc.text(k, margin + 2, y);
        doc.setFont('helvetica', 'normal'); doc.text(v, margin + 80, y);
        y += 6;
      });
      y += 4;

      // Section 2 : Résultats
      doc.setFontSize(11); doc.setFont('helvetica', 'bold');
      doc.text('2. Résultats du dimensionnement', margin, y); y += 7;

      const resRows = [
        ['Trafic offert (A)',       this.results.A + ' Erlang',  'A = n × h'],
        ['Circuits nécessaires (N)', String(this.results.N),     'Erlang ' + this.params.erlangModel + ' / GoS ' + this.params.gos + '%'],
        ['BW par appel',            this.results.bwPerCall + ' kbps', 'IP(20)+UDP(8)+RTP(12) = 40B overhead'],
        ['Bande passante totale',   this.results.bw,             'N × BW_appel' + (this.params.vad === 'oui' ? ' x 0.5 (VAD)' : '')],
        ['Délai bout en bout',      this.results.delay + ' ms',  'Seuil ITU-T G.114 : < 150 ms'],
        ['Gigue estimée',           this.results.jitter + ' ms', 'Seuil RFC 3550 : < 30 ms'],
        ['Score MOS',               this.results.mos + ' / 5',   'Cible ITU-T P.800 : >= 3.5'],
      ];
      doc.setFontSize(9);
      resRows.forEach(([k, v, ref], i) => {
        if (i % 2 === 0) { doc.setFillColor(245, 247, 250); doc.rect(margin, y - 4, 180, 6, 'F'); }
        doc.setFont('helvetica', 'bold');   doc.text(k, margin + 2, y);
        doc.setFont('helvetica', 'normal'); doc.text(v, margin + 70, y);
        doc.setTextColor(120, 120, 120);    doc.text(ref, margin + 110, y);
        doc.setTextColor(30, 30, 30);
        y += 6;
      });
      y += 4;

      // Section 3 : Interprétation
      doc.setFontSize(11); doc.setFont('helvetica', 'bold');
      doc.text('3. Interprétation', margin, y); y += 7;
      doc.setFontSize(9);  doc.setFont('helvetica', 'normal');
      const lines = doc.splitTextToSize(this.results.interpretation, 175);
      doc.text(lines, margin, y);
      y += lines.length * 5 + 6;

      // Section 4 : Graphiques pleine largeur
      doc.setFontSize(11); doc.setFont('helvetica', 'bold');
      doc.text('4. Graphiques', margin, y); y += 6;

      const { A, N } = this.results;
      const { gos, erlangModel } = this.params;
      const fn      = erlangModel === 'B' ? ErlangEngine.erlangB : ErlangEngine.erlangC;
      const A150    = parseFloat((A * 1.5).toFixed(1));
      const A200    = parseFloat((A * 2.0).toFixed(1));
      const N150    = erlangModel === 'B' ? ErlangEngine.circuitsB(A150, gos) : ErlangEngine.circuitsC(A150, gos);
      const N200    = erlangModel === 'B' ? ErlangEngine.circuitsB(A200, gos) : ErlangEngine.circuitsC(A200, gos);
      const bAtN    = (fn(N, A) * 100).toFixed(2);
      const bAtNm1  = (fn(N - 1, A) * 100).toFixed(2);

      const chartTitles = [
        'Courbe Erlang ' + erlangModel + ' — Blocage (%) vs Circuits (N)',
        'Analyse de sensibilite — Circuits requis vs Trafic offert',
      ];
      const chartDescs = [
        'Avec ' + A + ' Erlangs et GoS ' + gos + '%, il faut au minimum ' + N +
          ' circuits (blocage = ' + bAtN + '%). Avec ' + (N - 1) +
          ' circuits, le blocage monterait a ' + bAtNm1 + '%, depassant le seuil acceptable.',
        'Barre orange = configuration actuelle (' + A + ' E -> ' + N + ' circuits). ' +
          'Si trafic +50% (' + A150 + ' E) -> ' + N150 + ' circuits (+' + (N150 - N) + '). ' +
          'Si trafic x2 (' + A200 + ' E) -> ' + N200 + ' circuits (+' + (N200 - N) + ').',
      ];
      const charts = [this.erlangChart, this.sensitivityChart];

      for (let i = 0; i < charts.length; i++) {
        if (!charts[i]) continue;
        const imgData = charts[i].canvas.toDataURL('image/png');
        const imgW = 180, imgH = 80;
        if (y + imgH + 20 > 285) { doc.addPage(); y = margin; }

        // Titre du graphique
        doc.setFontSize(9); doc.setFont('helvetica', 'italic'); doc.setTextColor(80, 80, 80);
        doc.text(chartTitles[i], margin, y); y += 4;

        // Image
        doc.setTextColor(30, 30, 30);
        doc.addImage(imgData, 'PNG', margin, y, imgW, imgH);
        y += imgH + 3;

        // Description dynamique
        doc.setFontSize(8); doc.setFont('helvetica', 'normal'); doc.setTextColor(100, 100, 100);
        const descLines = doc.splitTextToSize(chartDescs[i], 175);
        if (y + descLines.length * 4 > 285) { doc.addPage(); y = margin; }
        doc.text(descLines, margin, y);
        y += descLines.length * 4 + 8;
      }

      // Pied de page
      doc.setFontSize(8); doc.setTextColor(150, 150, 150);
      doc.text('Généré le ' + new Date().toLocaleString('fr-FR') + ' · ESP/UCAD · DIC2 INFO / M1 GLSI · Dr FALL', margin, 290);

      doc.save('rapport_dimensionnement_voip_' + new Date().toISOString().slice(0, 10) + '.pdf');
      this.pdfLoading = false;
    },

    newCalc() {
      sessionStorage.removeItem('voip_params');
      sessionStorage.removeItem('voip_results');
      window.location.href = 'index.html';
    },
  };
}
