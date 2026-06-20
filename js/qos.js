// Évaluation de la qualité de service (QoS) VoIP

class QoSEngine {

  // Délai bout en bout estimé (ms)
  // = délai de packetisation + codage + jitter buffer + réseau
  static delay(codec, networkDelay) {
    const packetizationDelay = codec === 'G7231' ? 30 : 20;
    const codingDelay        = codec === 'G711'  ? 0.125 : codec === 'G729' ? 10 : 30;
    const jitterBuffer       = 20;
    return Math.round(packetizationDelay + codingDelay + jitterBuffer + (networkDelay || 40));
  }

  // Gigue estimée (ms)
  static jitter(networkDelay) {
    return Math.round((networkDelay || 40) * 0.3 + 5);
  }

  // Score MOS via modèle E simplifié (ITU-T G.107)
  // R-factor → MOS = 1 + 0.035R + 7×10⁻⁶ × R(R-60)(100-R)
  static mos(delay, jitter, codec) {
    let R = 93.2;
    if (delay > 150) R -= (delay - 150) * 0.1;
    if (delay > 400) R -= (delay - 400) * 0.5;
    if (jitter > 30) R -= (jitter - 30) * 0.5;
    if (codec === 'G729')  R -= 11;
    if (codec === 'G7231') R -= 16;
    R = Math.max(0, Math.min(R, 100));
    const mos = 1 + 0.035 * R + 7e-6 * R * (R - 60) * (100 - R);
    return Math.max(1, Math.min(5, mos)).toFixed(1);
  }

  // Texte d'interprétation automatique
  static interpretation(mos, delay, jitter, gos) {
    const mosNum = parseFloat(mos);
    const issues = [];
    if (gos  > 5)      issues.push('GoS trop élevé (' + gos + '% > 5% recommandé — ' + gos + '% des appels sont bloqués)');
    if (delay  > 150)  issues.push('délai excessif (' + delay + ' ms > 150 ms ITU-T G.114)');
    if (jitter > 30)   issues.push('gigue élevée (' + jitter + ' ms > 30 ms RFC 3550)');
    if (mosNum < 3.5)  issues.push('qualité vocale insuffisante (MOS ' + mos + ' < 3.5)');
    if (issues.length === 0) {
      return 'Configuration optimale. Tous les critères QoS sont respectés. Qualité vocale excellente (MOS ' + mos + '/5).';
    }
    return 'Attention : ' + issues.join(' · ') + '.';
  }
}
